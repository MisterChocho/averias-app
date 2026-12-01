"use client";

import { btn } from "@/components/ui";

export default function ImprimirNota() {
  return (
    <button type="button" className={btn.secundario} onClick={() => window.print()}>
      Imprimir o guardar PDF
    </button>
  );
}
