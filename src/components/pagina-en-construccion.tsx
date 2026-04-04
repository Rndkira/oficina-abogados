import { Construction } from "lucide-react";

interface Props {
  titulo: string;
  descripcion?: string;
}

export function PaginaEnConstruccion({ titulo, descripcion }: Props) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{titulo}</h1>
        {descripcion && <p className="text-gray-500 text-sm mt-1">{descripcion}</p>}
      </div>
      <div className="bg-white rounded-xl border border-gray-200 flex flex-col items-center justify-center py-20 text-center px-6">
        <div className="w-14 h-14 bg-amber-50 rounded-2xl flex items-center justify-center mb-4">
          <Construction className="w-7 h-7 text-amber-500" />
        </div>
        <h2 className="text-lg font-semibold text-gray-900 mb-2">Módulo en desarrollo</h2>
        <p className="text-sm text-gray-500 max-w-sm">
          Este módulo está siendo implementado. Estará disponible en la próxima versión.
        </p>
      </div>
    </div>
  );
}
