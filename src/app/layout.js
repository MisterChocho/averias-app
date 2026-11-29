import { Instrument_Serif } from "next/font/google";
import "./base.css";
import "./interfaz.css";
import "./operacion.css";
import "./acabados.css";
import "./transiciones.css";
import "./vivo.css";
import "./editorial.css";
import { ACTIVIDAD_MARCA, NOMBRE_MARCA } from "@/components/MarcaOrsted";

const display = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--fuente-display",
  display: "swap",
});

export const metadata = {
  title: `${NOMBRE_MARCA} ${ACTIVIDAD_MARCA} · Gestión de averías`,
  description: "Sistema de gestión de técnicos y órdenes de servicio",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={`h-full antialiased ${display.variable}`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
