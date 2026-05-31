import dynamic from "next/dynamic";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getDashboardChartsData } from "@/lib/dashboard/queries";
import {
  FileText,
  CreditCard,
  Scale,
  Calendar,
} from "lucide-react";

// Cargar gráficos de forma dinámica con SSR deshabilitado para evitar parpadeos de hidratación
const GraficoFinanciero = dynamic(
  () => import("@/components/dashboard/grafico-financiero").then((m) => m.GraficoFinanciero),
  { ssr: false }
);

const GraficoDistribucion = dynamic(
  () => import("@/components/dashboard/grafico-distribucion").then((m) => m.GraficoDistribucion),
  { ssr: false }
);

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

  // Queries en paralelo incluyendo los datos de los gráficos
  const [
    contratosActivos,
    pagosPendientes,
    casosAbiertos,
    proximasAudiencias,
    datosGraficos,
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
    getDashboardChartsData(session!.user),
  ]);

  const metricas = [
    {
      label: "Contratos Activos",
      valor: contratosActivos,
      icono: FileText,
      color: "blue",
      descripcion: "Contratos vigentes",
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
      descripcion: "Casos en proceso",
    },
    {
      label: "Audiencias Próximas",
      valor: proximasAudiencias.length,
      icono: Calendar,
      color: "green",
      descripcion: "Próximos 7 días",
    },
  ];

  const colorMap: Record<string, { badge: string; icon: string }> = {
    blue: {
      badge: "bg-blue-50/70 text-blue-600 border border-blue-100/50 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900/40",
      icon: "text-blue-600 bg-gradient-to-br from-blue-50 to-blue-100/50 dark:from-blue-950/40 dark:to-blue-900/20 dark:text-blue-400",
    },
    amber: {
      badge: "bg-amber-50/70 text-amber-600 border border-amber-100/50 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900/40",
      icon: "text-amber-600 bg-gradient-to-br from-amber-50 to-amber-100/50 dark:from-amber-950/40 dark:to-amber-900/20 dark:text-amber-400",
    },
    purple: {
      badge: "bg-purple-50/70 text-purple-600 border border-purple-100/50 dark:bg-purple-950/40 dark:text-purple-400 dark:border-purple-900/40",
      icon: "text-purple-600 bg-gradient-to-br from-purple-50 to-purple-100/50 dark:from-purple-950/40 dark:to-purple-900/20 dark:text-purple-400",
    },
    green: {
      badge: "bg-green-50/70 text-green-600 border border-green-100/50 dark:bg-green-950/40 dark:text-green-400 dark:border-green-900/40",
      icon: "text-green-600 bg-gradient-to-br from-green-50 to-green-100/50 dark:from-green-950/40 dark:to-green-900/20 dark:text-green-400",
    },
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Page header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-zinc-50 tracking-tight">Dashboard</h1>
          <p className="text-gray-500 dark:text-zinc-400 text-sm mt-0.5">
            {esAdmin ? "Vista ejecutiva y analítica global" : "Resumen analítico de tus asignaciones"}
          </p>
        </div>
      </div>

      {/* Métricas / KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {metricas.map((m) => {
          const Icon = m.icono;
          const styles = colorMap[m.color] || colorMap.blue;
          return (
            <div
              key={m.label}
              className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200/80 dark:border-zinc-800 p-5 flex items-start gap-4 hover:-translate-y-0.5 hover:shadow-xs hover:border-gray-300 dark:hover:border-zinc-700 transition-all duration-300 group"
            >
              <div className={`p-3 rounded-xl transition-transform duration-300 group-hover:scale-105 ${styles.icon}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <p className="text-2xl font-bold text-gray-950 dark:text-zinc-50 leading-none">{m.valor}</p>
                <p className="text-sm font-semibold text-gray-800 dark:text-zinc-200">{m.label}</p>
                <p className="text-xs text-gray-400 dark:text-zinc-500 font-medium">{m.descripcion}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Gráfico Financiero + Próximas Audiencias */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <GraficoFinanciero datos={datosGraficos.financiero} />
        </div>

        {/* Próximas audiencias card */}
        <div className="bg-white dark:bg-zinc-900 rounded-xl border border-gray-200 dark:border-zinc-800 flex flex-col h-[424px]">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-zinc-800">
            <h2 className="font-semibold text-gray-900 dark:text-zinc-100">Próximas Audiencias</h2>
            <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5">Próximos 7 días</p>
          </div>

          <div className="flex-1 overflow-y-auto min-h-0">
            {proximasAudiencias.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center py-10 px-5 text-center">
                <Calendar className="w-8 h-8 text-gray-300 dark:text-zinc-700 mb-2" />
                <p className="text-sm font-medium text-gray-500 dark:text-zinc-400">No hay audiencias programadas</p>
                <p className="text-xs text-gray-400 dark:text-zinc-500 mt-1 max-w-[200px]">No tienes audiencias pendientes para los próximos 7 días.</p>
              </div>
            ) : (
              <ul className="divide-y divide-gray-50 dark:divide-zinc-800">
                {proximasAudiencias.map((audiencia) => (
                  <li key={audiencia.id} className="px-5 py-3.5 flex items-start gap-3 hover:bg-gray-50/50 dark:hover:bg-zinc-800/20 transition">
                    <div className="w-2 h-2 mt-1.5 rounded-full bg-blue-600 flex-shrink-0 animate-pulse" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-gray-900 dark:text-zinc-100 truncate">
                        {audiencia.caso.titulo}
                      </p>
                      <p className="text-xs font-medium text-gray-600 dark:text-zinc-400 truncate mt-0.5">
                        {audiencia.titulo}
                      </p>
                      {audiencia.lugar && (
                        <p className="text-xs text-gray-400 dark:text-zinc-500 mt-0.5 truncate">
                          {audiencia.lugar}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <span className="text-[11px] font-semibold text-blue-700 bg-blue-50/60 border border-blue-100/50 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900/40 px-1.5 py-0.5 rounded">
                          {formatFecha(audiencia.fecha)}
                        </span>
                        <span className="text-[11px] font-semibold text-green-700 bg-green-50 border border-green-100/50 dark:bg-green-950/40 dark:text-green-400 dark:border-green-900/40 px-1.5 py-0.5 rounded">
                          {audiencia.estado}
                        </span>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Gráficos de distribución (Propiedades y Casos) */}
      <GraficoDistribucion
        propiedades={datosGraficos.propiedades}
        casos={datosGraficos.casos}
      />
    </div>
  );
}
