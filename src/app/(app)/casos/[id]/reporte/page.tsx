import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { canReadCasos } from "@/lib/casos/permissions";
import { getReporteCasoData } from "@/lib/reportes/pdf-queries";
import { BotonImpresion } from "@/components/reportes/boton-impresion";

interface Props {
  params: Promise<{ id: string }>;
}

function formatMonto(monto: number): string {
  return new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "DOP",
    minimumFractionDigits: 2,
  }).format(monto);
}

function formatFecha(date: Date, conHora: boolean = false): string {
  return new Intl.DateTimeFormat("es-DO", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: conHora ? "2-digit" : undefined,
    minute: conHora ? "2-digit" : undefined,
  }).format(date);
}

export default async function ReporteCasoPage({ params }: Props) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  if (!canReadCasos(session.user.rol)) {
    redirect("/dashboard");
    return null;
  }

  const { id } = await params;
  const caso = await getReporteCasoData(id);

  if (!caso) {
    notFound();
    return null;
  }

  // Calcular totales consolidados de honorarios
  const totalHonorariosDevengados = caso.honorarios.reduce((acc, h) => acc + h.monto, 0);
  const totalHonorariosPagados = caso.honorarios
    .filter((h) => h.estado === "PAGADO")
    .reduce((acc, h) => acc + h.monto, 0);
  const totalHonorariosPendientes = caso.honorarios
    .filter((h) => h.estado === "PENDIENTE" || h.estado === "PARCIAL")
    .reduce((acc, h) => acc + h.monto, 0);

  const tituloPdf = `Reporte-de-Caso_${caso.numero.replace(/\s+/g, "_")}`;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-zinc-950 transition-colors duration-200">
      {/* Botón Flotante Superior (no se imprime) */}
      <BotonImpresion tituloPdf={tituloPdf} />

      {/* Contenedor del Documento Físico */}
      <main className="max-w-4xl mx-auto my-6 bg-white dark:bg-zinc-900 border border-gray-250 dark:border-zinc-800 p-8 shadow-xs rounded-xl transition-colors dark:text-zinc-100">
        
        {/* Encabezado Membretado */}
        <section className="flex flex-col sm:flex-row sm:justify-between items-start gap-4 border-b-2 border-gray-900 dark:border-zinc-700 pb-5">
          <div className="space-y-1">
            <h2 className="text-xl font-black text-blue-900 dark:text-blue-400 tracking-tight uppercase leading-none">
              Oficina de Abogados & Asoc.
            </h2>
            <p className="text-xs text-gray-500 dark:text-zinc-400 font-semibold">
              Gestión Legal e Inmobiliaria Profesional
            </p>
            <p className="text-[10px] text-gray-400 dark:text-zinc-500 font-medium">
              Av. Anacaona No. 45, Bella Vista, Santo Domingo, R.D. · RNC: 1-31-12345-6
            </p>
          </div>
          <div className="text-right space-y-0.5">
            <h3 className="text-sm font-bold text-gray-800 dark:text-zinc-300">INFORME LEGAL EJECUTIVO</h3>
            <p className="text-xs text-gray-400 dark:text-zinc-500 font-semibold">
              Fecha de Emisión: {formatFecha(new Date())}
            </p>
          </div>
        </section>

        {/* Datos del Cliente y Abogado Asignado */}
        <section className="my-6 bg-gray-50 dark:bg-zinc-800/40 rounded-xl border border-gray-150 dark:border-zinc-800 p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="text-[10px] uppercase font-bold text-gray-400 dark:text-zinc-500 tracking-wider">
              Cliente Legal Representado
            </h4>
            <p className="text-sm font-bold text-gray-900 dark:text-zinc-100 mt-1">
              {caso.cliente.nombre}
            </p>
            <p className="text-xs text-gray-600 dark:text-zinc-400 mt-0.5">
              Cédula / Pasaporte: {caso.cliente.cedula ?? "—"}
            </p>
            <p className="text-xs text-gray-600 dark:text-zinc-400">
              RNC: {caso.cliente.rnc ?? "—"}
            </p>
          </div>
          <div className="md:text-right md:space-y-0.5">
            <h4 className="text-[10px] uppercase font-bold text-gray-400 dark:text-zinc-500 tracking-wider">
              Abogado Asignado / Gestor
            </h4>
            <p className="text-sm font-bold text-gray-900 dark:text-zinc-100 mt-1">
              {caso.abogado.nombre}
            </p>
            <p className="text-xs text-gray-600 dark:text-zinc-400 mt-0.5">
              Email: {caso.abogado.email}
            </p>
          </div>
        </section>

        {/* Información del Expediente */}
        <section className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
            1. Detalles Generales del Expediente
          </h3>
          <div className="overflow-hidden border border-gray-200 dark:border-zinc-800 rounded-lg p-4 bg-white dark:bg-zinc-900 space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-xs">
              <div>
                <span className="font-semibold text-gray-400 dark:text-zinc-500 block">Número de Caso</span>
                <span className="font-bold text-gray-900 dark:text-zinc-100 text-sm">{caso.numero}</span>
              </div>
              <div>
                <span className="font-semibold text-gray-400 dark:text-zinc-500 block">Tribunal competente</span>
                <span className="font-semibold text-gray-800 dark:text-zinc-200">{caso.tribunal ?? "—"}</span>
              </div>
              <div>
                <span className="font-semibold text-gray-400 dark:text-zinc-500 block">Número de Expediente</span>
                <span className="font-semibold text-gray-800 dark:text-zinc-200">{caso.expediente ?? "—"}</span>
              </div>
              <div>
                <span className="font-semibold text-gray-400 dark:text-zinc-500 block">Jurisdicción / Tipo</span>
                <span className="font-semibold text-gray-850 dark:text-zinc-250 font-bold">{caso.tipo}</span>
              </div>
              <div>
                <span className="font-semibold text-gray-400 dark:text-zinc-500 block">Fecha de Apertura</span>
                <span className="font-semibold text-gray-800 dark:text-zinc-200">{formatFecha(caso.fechaApertura)}</span>
              </div>
              <div>
                <span className="font-semibold text-gray-400 dark:text-zinc-500 block">Estado del Litigio</span>
                <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 mt-0.5">
                  {caso.estado}
                </span>
              </div>
            </div>
            {caso.descripcion && (
              <div className="border-t border-gray-100 dark:border-zinc-800 pt-3">
                <span className="font-semibold text-gray-400 dark:text-zinc-500 block text-[10px] uppercase">
                  Síntesis del Conflicto / Objeto del Proceso
                </span>
                <p className="text-xs text-gray-700 dark:text-zinc-300 mt-1 leading-relaxed break-words">
                  {caso.descripcion}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Historial Procesal y Audiencias */}
        <section className="space-y-3 mt-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
            2. Bitácora de Actuaciones y Audiencias
          </h3>
          <div className="overflow-hidden border border-gray-200 dark:border-zinc-800 rounded-lg">
            <table className="min-w-full text-xs">
              <thead className="bg-gray-50 dark:bg-zinc-800/40 text-gray-600 dark:text-zinc-300 font-semibold border-b border-gray-200 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-2 text-left">Fecha y Hora</th>
                  <th className="px-4 py-2 text-left">Audiencia / Evento</th>
                  <th className="px-4 py-2 text-left">Sala / Tribunal</th>
                  <th className="px-4 py-2 text-center">Estado</th>
                  <th className="px-4 py-2 text-left">Resultado / Notas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-zinc-800 text-gray-700 dark:text-zinc-300">
                {caso.audiencias.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-3 text-center text-gray-400">
                      Sin audiencias ni comparecencias registradas en el historial
                    </td>
                  </tr>
                ) : (
                  caso.audiencias.map((aud) => (
                    <tr key={aud.id}>
                      <td className="px-4 py-2 font-semibold">
                        {formatFecha(aud.fecha, true)}
                      </td>
                      <td className="px-4 py-2 font-bold">{aud.titulo}</td>
                      <td className="px-4 py-2">{aud.lugar ?? "—"}</td>
                      <td className="px-4 py-2 text-center">
                        <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          aud.estado === "PROGRAMADA"
                            ? "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400"
                            : aud.estado === "REALIZADA"
                            ? "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400"
                            : "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400"
                        }`}>
                          {aud.estado}
                        </span>
                      </td>
                      <td className="px-4 py-2 max-w-[200px] truncate leading-relaxed">
                        {aud.resultado ?? aud.notas ?? "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Desglose de Honorarios */}
        <section className="space-y-3 mt-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
            3. Relación de Honorarios Profesionales y Costas
          </h3>
          <div className="overflow-hidden border border-gray-200 dark:border-zinc-800 rounded-lg">
            <table className="min-w-full text-xs">
              <thead className="bg-gray-50 dark:bg-zinc-800/40 text-gray-600 dark:text-zinc-300 font-semibold border-b border-gray-200 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-2 text-left">Concepto / Descripción</th>
                  <th className="px-4 py-2 text-center">Fecha Emisión</th>
                  <th className="px-4 py-2 text-right">Monto Devengado</th>
                  <th className="px-4 py-2 text-center">Estado Pago</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-zinc-800 text-gray-700 dark:text-zinc-300">
                {caso.honorarios.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-3 text-center text-gray-400">
                      Sin honorarios cargados al expediente
                    </td>
                  </tr>
                ) : (
                  caso.honorarios.map((h) => (
                    <tr key={h.id}>
                      <td className="px-4 py-2 font-bold">{h.descripcion}</td>
                      <td className="px-4 py-2 text-center">
                        {formatFecha(h.fechaEmision)}
                      </td>
                      <td className="px-4 py-2 text-right font-semibold">
                        {formatMonto(h.monto)}
                      </td>
                      <td className="px-4 py-2 text-center">
                        <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          h.estado === "PAGADO"
                            ? "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400"
                            : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"
                        }`}>
                          {h.estado}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Consolidado de Liquidación */}
        <section className="my-6 bg-gray-50 dark:bg-zinc-800/40 rounded-xl border border-gray-150 dark:border-zinc-800 p-4 page-break-avoid">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400 mb-3">
            4. Balance Financiero del Expediente
          </h3>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="border-r border-gray-200 dark:border-zinc-800 last:border-0">
              <span className="text-[10px] uppercase font-bold text-gray-400 dark:text-zinc-500">Total Devengado</span>
              <p className="text-sm font-black text-gray-950 dark:text-zinc-50 mt-1">{formatMonto(totalHonorariosDevengados)}</p>
            </div>
            <div className="border-r border-gray-200 dark:border-zinc-800 last:border-0">
              <span className="text-[10px] uppercase font-bold text-gray-400 dark:text-zinc-500">Monto Liquidado</span>
              <p className="text-sm font-black text-green-700 dark:text-green-400 mt-1">{formatMonto(totalHonorariosPagados)}</p>
            </div>
            <div className="last:border-0">
              <span className="text-[10px] uppercase font-bold text-gray-400 dark:text-zinc-500">Balance Pendiente</span>
              <p className="text-sm font-black text-amber-600 dark:text-amber-400 mt-1">{formatMonto(totalHonorariosPendientes)}</p>
            </div>
          </div>
        </section>

        {/* Sección de Firmas de Cierre */}
        <section className="grid grid-cols-2 gap-8 mt-12 pt-6 border-t border-gray-200 dark:border-zinc-800 page-break-avoid">
          <div className="flex flex-col items-center">
            <div className="w-48 border-b border-gray-400 dark:border-zinc-600 h-10" />
            <span className="text-[10px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-wider mt-2">
              Firma del Abogado Gestor
            </span>
            <span className="text-[9px] text-gray-400 dark:text-zinc-500 font-medium">
              Oficina de Abogados & Asoc.
            </span>
          </div>
          <div className="flex flex-col items-center">
            <div className="w-48 border-b border-gray-400 dark:border-zinc-600 h-10" />
            <span className="text-[10px] font-bold text-gray-400 dark:text-zinc-500 uppercase tracking-wider mt-2">
              Firma del Cliente
            </span>
            <span className="text-[9px] text-gray-400 dark:text-zinc-500 font-medium">
              Conformidad de Informe Procesal
            </span>
          </div>
        </section>

      </main>
    </div>
  );
}
