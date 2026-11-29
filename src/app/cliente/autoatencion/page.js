// HU15 · Autoatención: recomendaciones simples para problemas comunes (JOJO-147 frontend) — Sneider Araneda
// No requiere registrar una avería ni llenar formularios.
import Link from "next/link";
import Icono from "@/components/Icono";
import { Encabezado, Aviso, btn } from "@/components/ui";

const PROBLEMAS = [
  {
    titulo: "No tengo internet",
    icono: "ayuda",
    pasos: [
      "Mira el router: la luz de energía debe estar encendida y fija.",
      "Revisa que el cable que llega al router esté bien conectado, sin dobleces ni jalones.",
      "Apaga el router, espera 30 segundos y vuelve a encenderlo.",
      "Espera 2 minutos y comprueba si la luz de internet queda fija.",
    ],
  },
  {
    titulo: "Mi internet va lento",
    icono: "ayuda",
    pasos: [
      "Desconecta los equipos que no estés usando (celulares, TV, consolas).",
      "Reinicia el router: apágalo 30 segundos y vuelve a encenderlo.",
      "Acércate al router o prueba conectando tu computadora con un cable de red.",
    ],
  },
  {
    titulo: "Mi equipo no enciende",
    icono: "ayuda",
    pasos: [
      "Verifica que el cargador esté bien conectado al enchufe y al equipo.",
      "Prueba con otro enchufe de la casa.",
      "Mantén presionado el botón de encendido por 5 segundos.",
    ],
  },
  {
    titulo: "No tengo señal de TV",
    icono: "ayuda",
    pasos: [
      "Comprueba que el decodificador esté encendido.",
      "Revisa que el televisor esté en la entrada (HDMI) correcta.",
      "Desconecta el decodificador de la corriente 30 segundos y vuelve a conectarlo.",
    ],
  },
];

export default function ClienteAutoatencion() {
  return (
    <div className="space-y-6">
      <Encabezado
        etiqueta="Autoatención"
        titulo="Resuelve problemas comunes"
        descripcion="Prueba estos pasos sencillos antes de reportar. No necesitas registrar nada para verlos."
      />

      <div className="grid gap-3">
        {PROBLEMAS.map((p, indice) => (
          <details key={p.titulo} name="problemas-frecuentes" open={indice === 0} className="nexus-superficie nexus-acordeon">
            <summary>
              <span className="nexus-icono"><Icono nombre={p.icono} /></span>
              <span>{p.titulo}</span>
              <Icono nombre="chevron" />
            </summary>
            <ol className="nexus-acordeon-pasos space-y-3">
              {p.pasos.map((paso, i) => (
                <li key={i} className="flex gap-3 text-sm text-slate-700">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-marca-50 text-xs font-semibold text-marca-700">
                    {i + 1}
                  </span>
                  <span>{paso}</span>
                </li>
              ))}
            </ol>
          </details>
        ))}
      </div>

      <Aviso
        tipo="info"
        titulo="¿Sigue sin funcionar?"
        acciones={
          <Link href="/cliente/reportar" className={btn.chico}>
            <Icono nombre="averias" className="h-4 w-4" />
            Reportar avería
          </Link>
        }
      >
        Puedes reportar la avería desde el sistema o comunicarte con nuestro Call Center para que te atiendan.
      </Aviso>
    </div>
  );
}
