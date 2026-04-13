import { auth } from "@/lib/auth";
import { getReportesOverview } from "@/lib/reportes/queries";
import { redirect } from "next/navigation";

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "DOP",
    minimumFractionDigits: 0,
  }).format(value);
}

function formatDate(value: Date): string {
  return new Intl.DateTimeFormat("es-DO", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(value);
}

export default async function ReportesPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
    return null;
  }

  const reportes = await getReportesOverview(session.user);

  const kpis = [
    { label: "Contratos activos", value: reportes.kpis.contratosActivos },
    { label: "Pagos pendientes", value: reportes.kpis.pagosPendientes },
    { label: "Casos abiertos", value: reportes.kpis.casosAbiertos },
    { label: "Audiencias próximas", value: reportes.kpis.audienciasProximas },
    { label: "Total propiedades", value: reportes.kpis.totalPropiedades },
    { label: "Propiedades disponibles", value: reportes.kpis.propiedadesDisponibles },
    { label: "Total propietarios", value: reportes.kpis.totalPropietarios },
    { label: "Total inquilinos", value: reportes.kpis.totalInquilinos },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reportes</h1>
        <p className="text-sm text-gray-500 mt-1">Vista ejecutiva de métricas inmobiliarias y legales</p>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <article key={kpi.label} className="bg-white rounded-xl border border-gray-200 p-5">
            <p className="text-2xl font-bold text-gray-900">{kpi.value}</p>
            <p className="text-sm text-gray-600 mt-1">{kpi.label}</p>
          </article>
        ))}
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <article className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Resumen inmobiliario</h2>

          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">Propiedades por estado</h3>
            <ul className="space-y-1 text-sm text-gray-600">
              {reportes.resumenInmobiliario.propiedadesPorEstado.length === 0 ? (
                <li>Sin datos</li>
              ) : (
                reportes.resumenInmobiliario.propiedadesPorEstado.map((item) => (
                  <li key={item.estado} className="flex items-center justify-between">
                    <span>{item.estado}</span>
                    <span className="font-medium text-gray-900">{item.total}</span>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">Propiedades por tipo</h3>
            <ul className="space-y-1 text-sm text-gray-600">
              {reportes.resumenInmobiliario.propiedadesPorTipo.length === 0 ? (
                <li>Sin datos</li>
              ) : (
                reportes.resumenInmobiliario.propiedadesPorTipo.map((item) => (
                  <li key={item.tipo} className="flex items-center justify-between">
                    <span>{item.tipo}</span>
                    <span className="font-medium text-gray-900">{item.total}</span>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">Top propietarios (5)</h3>
            <ul className="space-y-1 text-sm text-gray-600">
              {reportes.resumenInmobiliario.topPropietarios.length === 0 ? (
                <li>Sin datos</li>
              ) : (
                reportes.resumenInmobiliario.topPropietarios.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2">
                    <span className="truncate">{item.nombre}</span>
                    <span className="font-medium text-gray-900">{item.totalPropiedades}</span>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">Top inquilinos (5)</h3>
            <ul className="space-y-1 text-sm text-gray-600">
              {reportes.resumenInmobiliario.topInquilinos.length === 0 ? (
                <li>Sin datos</li>
              ) : (
                reportes.resumenInmobiliario.topInquilinos.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2">
                    <span className="truncate">{item.nombre}</span>
                    <span className="font-medium text-gray-900">{item.totalContratos}</span>
                  </li>
                ))
              )}
            </ul>
          </div>
        </article>

        <article className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Resumen legal</h2>

          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">Clientes por tipo</h3>
            <ul className="space-y-1 text-sm text-gray-600">
              {reportes.resumenLegal.clientesPorTipo.length === 0 ? (
                <li>Sin datos</li>
              ) : (
                reportes.resumenLegal.clientesPorTipo.map((item) => (
                  <li key={item.tipo} className="flex items-center justify-between">
                    <span>{item.tipo}</span>
                    <span className="font-medium text-gray-900">{item.total}</span>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">Casos por estado</h3>
            <ul className="space-y-1 text-sm text-gray-600">
              {reportes.resumenLegal.casosPorEstado.length === 0 ? (
                <li>Sin datos</li>
              ) : (
                reportes.resumenLegal.casosPorEstado.map((item) => (
                  <li key={item.estado} className="flex items-center justify-between">
                    <span>{item.estado}</span>
                    <span className="font-medium text-gray-900">{item.total}</span>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-medium text-gray-700 mb-2">Próximas audiencias</h3>
            <ul className="space-y-2 text-sm text-gray-600">
              {reportes.resumenLegal.proximasAudiencias.length === 0 ? (
                <li>Sin audiencias próximas</li>
              ) : (
                reportes.resumenLegal.proximasAudiencias.map((audiencia) => (
                  <li key={audiencia.id} className="rounded-lg border border-gray-100 p-3">
                    <p className="font-medium text-gray-900">{audiencia.caso.titulo}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{audiencia.titulo}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {formatDate(audiencia.fecha)}
                      {audiencia.lugar ? ` · ${audiencia.lugar}` : ""}
                    </p>
                  </li>
                ))
              )}
            </ul>
          </div>
        </article>
      </section>

      <section className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">Pagos pendientes recientes</h2>
        </div>

        {reportes.pagosPendientesRecientes.length === 0 ? (
          <div className="px-5 py-8 text-sm text-gray-500">No hay pagos pendientes.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-5 py-3 text-left font-medium">Contrato</th>
                  <th className="px-5 py-3 text-left font-medium">Inquilino</th>
                  <th className="px-5 py-3 text-left font-medium">Propiedad</th>
                  <th className="px-5 py-3 text-left font-medium">Período</th>
                  <th className="px-5 py-3 text-left font-medium">Vencimiento</th>
                  <th className="px-5 py-3 text-left font-medium">Monto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {reportes.pagosPendientesRecientes.map((pago) => (
                  <tr key={pago.id} className="text-gray-700">
                    <td className="px-5 py-3">{pago.contrato.numero}</td>
                    <td className="px-5 py-3">{pago.contrato.inquilino.nombre}</td>
                    <td className="px-5 py-3">{pago.contrato.propiedad.nombre}</td>
                    <td className="px-5 py-3">
                      {pago.mes}/{pago.anio}
                    </td>
                    <td className="px-5 py-3">{formatDate(pago.fechaVencimiento)}</td>
                    <td className="px-5 py-3 font-medium text-gray-900">{formatCurrency(pago.montoBruto)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
