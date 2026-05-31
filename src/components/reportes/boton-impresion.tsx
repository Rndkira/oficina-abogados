"use client";

import { Printer, ChevronLeft } from "lucide-react";
import { useRouter } from "next/navigation";

interface Props {
  tituloPdf: string;
}

export function BotonImpresion({ tituloPdf }: Props) {
  const router = useRouter();

  const handlePrint = () => {
    // Cambiar temporalmente el título del documento para que al guardar como PDF
    // el archivo resultante adopte este nombre exacto por defecto en el navegador.
    const originalTitle = document.title;
    document.title = tituloPdf;
    
    window.print();
    
    document.title = originalTitle;
  };

  return (
    <div className="no-print bg-white dark:bg-zinc-900 border-b border-gray-200 dark:border-zinc-800 px-6 py-4 flex items-center justify-between shadow-xs transition-colors">
      <button
        onClick={() => router.back()}
        className="inline-flex items-center gap-2 rounded-lg border border-gray-300 dark:border-zinc-700 px-3.5 py-2 text-sm font-medium text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition"
      >
        <ChevronLeft className="w-4 h-4" />
        Volver
      </button>

      <button
        onClick={handlePrint}
        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 shadow-xs hover:shadow-md transition-all duration-200"
      >
        <Printer className="w-4 h-4" />
        Imprimir / Guardar PDF
      </button>
    </div>
  );
}
