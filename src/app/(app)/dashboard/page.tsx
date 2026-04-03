import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  FileText,
  CreditCard,
  Scale,
  Calendar,
} from "lucide-react";

function formatFecha(date: Date): string {
  return new Intl.DateTimeFormat("es-DO", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatMonto(monto: number): string {
  return new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "DOP",
    minimumFractionDigits: 0,
  }).format(monto);
}

export default async function DashboardPage() {
  const session = await auth();
  const esAdmin =
    session!.user.rol === "ADMIN" || session!.user.rol === "SUPER_ADMIN";
  const abogadoId = session!.user.id;

  const whereAbogado = esAdmin ? {} : { abogadoId };
  const whereAbogadoCaso = esAdmin ? {} : { abogadoId };

  const ahora = new Date();
  const en7Dias = new Date(ahora.getTime() + 7 * 24 * 60 * 60 * 1000);

  // Todas las queries en paralelo
  const [
    contratosActivos,
    pagosPendientes,
    casosAbiertos,
    proximasAudiencias,
  ] = await Promise.all([
    prisma.contrato.count({
      where: { ...whereAbogado, estado: "ACTIVO" },
    }),
    prisma.pago.aggregate({
      where: {
        estado: "PENDIENTE",
        contrato: esAdmin ? {} : { abogadoId },
      },
      _count: true,
      _sum: { montoBruto: true },
    }),
    prisma.caso.count({
      where: {
        ...whereAbogadoCaso,
        estado: { in: ["ABIERTO", "EN_PROCESO"] },
      },
    }),
    prisma.audiencia.findMany({
      where: {
        estado: "PROGRAMADA",
        fecha: { gte: ahora, lte: en7Dias },
        caso: esAdmin ? {} : { abogadoId },
      },
      include: {
        caso: { select: { titulo: true, tipo: true } },
      },
      orderBy: { fecha: "asc" },
      take: 5,
    }),
  ]);

  const metricas = [
    {
      label: "Contratos Activos",
      valor: contratosActivos,
      icono: FileText,
      color: "blue",
      descripcion: "Contratos de arrendamiento vigentes",
    },
    {
      label: "Pagos Pendientes",
      valor: pagosPendientes._count,
      icono: CreditCard,
      color: "amber",
      descripcion: pagosPendientes._sum.montoBruto
        ? formatMonto(pagosPendientes._sum.montoBruto)
        : "Sin monto pendiente",
    },
    {
      label: "Casos Abiertos",
      valor: casosAbiertos,
      icono: Scale,
      color: "purple",
      descripcion: "Casos en proceso o abiertos",
    },
    {
      label: "Audiencias Próximas",
      valor: proximasAudiencias.length,
      icono: Calendar,
      color: "green",
      descripcion: "En los próximos 7 días",
    },
  ];

  const colorMap: Record<string, string> = {
    blue: "bg-blue-50 text-blue-600",
    amber: "bg-amber-50 text-amber-600",
    purple: "bg-purple-50 text-purple-600",
    green: "bg-green-50 text-green-600",
  };

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">
          {esAdmin ? "Vista global del sistema" : "Tus casos y propiedades"}
        </p>
      </div>

      {/* Métricas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {metricas.map((m) => {
          const Icon = m.icono;
          return (
            <div
              key={m.label}
              className="bg-white rounded-xl border border-gray-200 p-5 flex items-start gap-4"
            >
              <div className={`p-2.5 rounded-lg ${colorMap[m.color]}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{m.valor}</p>
                <p className="text-sm font-medium text-gray-700">{m.label}</p>
                <p className="text-xs text-gray-400 mt-0.5">{m.descripcion}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Próximas audiencias */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Próximas Audiencias</h2>
          <p className="text-xs text-gray-500 mt-0.5">Próximos 7 días</p>
        </div>

        {proximasAudiencias.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <Calendar className="w-8 h-8 text-gray-300 mx-auto mb-2" />
            <p className="text-sm text-gray-500">No hay audiencias programadas en los próximos 7 días</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {proximasAudiencias.map((audiencia) => (
              <li key={audiencia.id} className="px-5 py-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {audiencia.caso.titulo}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {audiencia.titulo}
                    {audiencia.lugar ? ` · ${audiencia.lugar}` : ""}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-xs font-medium text-gray-700">
                    {formatFecha(audiencia.fecha)}
                  </p>
                  <span className="inline-block mt-1 text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                    {audiencia.estado}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
