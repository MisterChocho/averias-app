import Image from "next/image";

export const NOMBRE_MARCA = "Orsted";
export const ACTIVIDAD_MARCA = "Comunicaciones";

export default function MarcaOrsted({ className, principal = false }) {
  return (
    <span className={`marca-orsted ${className ?? ""}`} role="img" aria-label={`${NOMBRE_MARCA} ${ACTIVIDAD_MARCA}`}>
      <span className="marca-orsted-emblema">
        <Image
          src="/nexus-comunicaciones-transparente.webp"
          alt=""
          width={720}
          height={287}
          loading={principal ? "eager" : undefined}
          unoptimized
        />
      </span>
      <span className="marca-orsted-texto" aria-hidden="true">
        <strong>{NOMBRE_MARCA}</strong>
        <span>{ACTIVIDAD_MARCA}</span>
      </span>
    </span>
  );
}
