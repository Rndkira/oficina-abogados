import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { canReadPropietarios } from "@/lib/propietarios/permissions";
import { getReportePropietarioData } from "@/lib/reportes/pdf-queries";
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

function formatFecha(date: Date): string {
  return new Intl.DateTimeFormat("es-DO", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export default async function ReportePropietarioPage({ params }: Props) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  if (!canReadPropietarios(session.user.rol)) {
    redirect("/dashboard");
    return null;
  }

  const { id } = await params;
  const propietario = await getReportePropietarioData(id);

  if (!propietario) {
    notFound();
    return null;
  }

  // Aplanar todos los pagos del propietario para consolidar totales y listarlos
  const todosLosPagos = propietario.propiedades.flatMap((prop) =>
    prop.contratos.flatMap((con) =>
      con.pagos.map((pago) => ({
        propiedadNombre: prop.nombre,
        inquilinoNombre: con.inquilino.nombre,
        contratoNumero: con.numero,
        ...pago,
      }))
    )
  ).sort((a, b) => b.anio - a.anio || b.mes - a.mes);

  // Calcular totales consolidados (solo de pagos PAGADOS o PARCIALES)
  const pagosEfectivos = todosLosPagos.filter((p) => p.estado === "PAGADO" || p.estado === "PARCIAL");
  const rentaTotalRecaudada = pagosEfectivos.reduce((acc, p) => acc + p.montoBruto, 0);
  const comisionesTotales = pagosEfectivos.reduce((acc, p) => acc + p.comisionOficina, 0);
  const netoTotalTransferido = pagosEfectivos.reduce((acc, p) => acc + p.montoNeto, 0);

  const pagosPendientes = todosLosPagos.filter((p) => p.estado === "PENDIENTE" || p.estado === "ATRASADO");
  const totalPendienteCobro = pagosPendientes.reduce((acc, p) => acc + p.montoBruto, 0);

  const tituloPdf = `Estado-de-Cuenta_${propietario.nombre.replace(/\s+/g, "_")}`;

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
            <h3 className="text-sm font-bold text-gray-800 dark:text-zinc-300">ESTADO DE CUENTA</h3>
            <p className="text-xs text-gray-400 dark:text-zinc-500 font-semibold">
              Fecha de Emisión: {formatFecha(new Date())}
            </p>
          </div>
        </section>

        {/* Datos del Cliente Propietario */}
        <section className="my-6 bg-gray-50 dark:bg-zinc-800/40 rounded-xl border border-gray-150 dark:border-zinc-800 p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <h4 className="text-[10px] uppercase font-bold text-gray-400 dark:text-zinc-500 tracking-wider">
              Propietario / Dueño de Locales
            </h4>
            <p className="text-sm font-bold text-gray-900 dark:text-zinc-100 mt-1">
              {propietario.nombre}
            </p>
            <p className="text-xs text-gray-600 dark:text-zinc-400 mt-0.5">
              Cédula: {propietario.cedula}
            </p>
          </div>
          <div className="md:text-right md:space-y-0.5">
            <h4 className="text-[10px] uppercase font-bold text-gray-400 dark:text-zinc-500 tracking-wider">
              Datos de Contacto
            </h4>
            <p className="text-xs text-gray-700 dark:text-zinc-300 mt-1 font-semibold">
              Tel: {propietario.telefono ?? "—"}
            </p>
            <p className="text-xs text-gray-700 dark:text-zinc-300">
              Email: {propietario.email ?? "—"}
            </p>
          </div>
        </section>

        {/* Resumen Inmobiliario */}
        <section className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
            1. Relación de Propiedades y Ocupación
          </h3>
          <div className="overflow-hidden border border-gray-200 dark:border-zinc-800 rounded-lg">
            <table className="min-w-full text-xs">
              <thead className="bg-gray-50 dark:bg-zinc-800/40 text-gray-600 dark:text-zinc-300 font-semibold border-b border-gray-200 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-2 text-left">Propiedad</th>
                  <th className="px-4 py-2 text-left">Dirección / Sector</th>
                  <th className="px-4 py-2 text-left">Inquilino</th>
                  <th className="px-4 py-2 text-right">Renta Mensual</th>
                  <th className="px-4 py-2 text-center">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-zinc-800 text-gray-700 dark:text-zinc-300">
                {propietario.propiedades.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-3 text-center text-gray-400">
                      Sin propiedades asociadas
                    </td>
                  </tr>
                ) : (
                  propietario.propiedades.map((prop) => {
                    const contratoActivo = prop.contratos[0];
                    return (
                      <tr key={prop.id}>
                        <td className="px-4 py-2 font-bold">{prop.nombre}</td>
                        <td className="px-4 py-2 truncate max-w-[200px]">{prop.direccion}</td>
                        <td className="px-4 py-2 font-semibold">
                          {contratoActivo ? contratoActivo.inquilino.nombre : "—"}
                        </td>
                        <td className="px-4 py-2 text-right font-semibold">
                          {contratoActivo ? formatMonto(contratoActivo.montoArriendo) : "—"}
                        </td>
                        <td className="px-4 py-2 text-center">
                          <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            prop.estado === "ARRENDADA"
                              ? "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400"
                              : "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400"
                          }`}>
                            {prop.estado}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Historial Financiero y Comisiones */}
        <section className="space-y-3 mt-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400">
            2. Desglose Detallado de Cobros y Comisiones Debitadas
          </h3>
          <div className="overflow-hidden border border-gray-200 dark:border-zinc-800 rounded-lg">
            <table className="min-w-full text-xs">
              <thead className="bg-gray-50 dark:bg-zinc-800/40 text-gray-600 dark:text-zinc-300 font-semibold border-b border-gray-200 dark:border-zinc-800">
                <tr>
                  <th className="px-4 py-2 text-left">Propiedad</th>
                  <th className="px-4 py-2 text-left">Inquilino</th>
                  <th className="px-4 py-2 text-center">Periodo</th>
                  <th className="px-4 py-2 text-right">Renta Recaudada (Bruto)</th>
                  <th className="px-4 py-2 text-right">Comisión Oficina (Debitado)</th>
                  <th className="px-4 py-2 text-right">Monto Neto a Transferir</th>
                  <th className="px-4 py-2 text-center">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-zinc-800 text-gray-700 dark:text-zinc-300">
                {todosLosPagos.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-3 text-center text-gray-400">
                      Sin cobros registrados en el historial
                    </td>
                  </tr>
                ) : (
                  todosLosPagos.map((pago) => (
                    <tr key={pago.id}>
                      <td className="px-4 py-2 font-bold">{pago.propiedadNombre}</td>
                      <td className="px-4 py-2 font-medium">{pago.inquilinoNombre}</td>
                      <td className="px-4 py-2 text-center">
                        {String(pago.mes).padStart(2, "0")}/{pago.anio}
                      </td>
                      <td className="px-4 py-2 text-right font-semibold">
                        {formatMonto(pago.montoBruto)}
                      </td>
                      <td className="px-4 py-2 text-right text-red-600 dark:text-red-400 font-semibold">
                        - {formatMonto(pago.comisionOficina)}
                      </td>
                      <td className="px-4 py-2 text-right text-green-700 dark:text-green-400 font-bold">
                        {formatMonto(pago.montoNeto)}
                      </td>
                      <td className="px-4 py-2 text-center">
                        <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          pago.estado === "PAGADO"
                            ? "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400"
                            : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"
                        }`}>
                          {pago.estado}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Resumen de Totales Consolidados */}
        <section className="my-6 bg-gray-50 dark:bg-zinc-800/40 rounded-xl border border-gray-150 dark:border-zinc-800 p-4 page-break-avoid">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-zinc-400 mb-3">
            3. Consolidado de Liquidación Financiera (Efectivo)
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            <div className="border-r border-gray-200 dark:border-zinc-800 last:border-0">
              <span className="text-[10px] uppercase font-bold text-gray-400 dark:text-zinc-500">Recaudación Bruta</span>
              <p className="text-sm font-black text-gray-950 dark:text-zinc-50 mt-1">{formatMonto(rentaTotalRecaudada)}</p>
            </div>
            <div className="border-r border-gray-200 dark:border-zinc-800 last:border-0">
              <span className="text-[10px] uppercase font-bold text-gray-400 dark:text-zinc-500">Comisiones Debitadas</span>
              <p className="text-sm font-black text-red-600 dark:text-red-400 mt-1">- {formatMonto(comisionesTotales)}</p>
            </div>
            <div className="border-r border-gray-200 dark:border-zinc-800 last:border-0">
              <span className="text-[10px] uppercase font-bold text-gray-400 dark:text-zinc-500">Neto Liquidado</span>
              <p className="text-sm font-black text-green-700 dark:text-green-400 mt-1">{formatMonto(netoTotalTransferido)}</p>
            </div>
            <div className="last:border-0">
              <span className="text-[10px] uppercase font-bold text-gray-400 dark:text-zinc-500">Pendiente de Cobro</span>
              <p className="text-sm font-black text-amber-600 dark:text-amber-400 mt-1">{formatMonto(totalPendienteCobro)}</p>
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
              Firma del Propietario
            </span>
            <span className="text-[9px] text-gray-400 dark:text-zinc-500 font-medium">
              Conformidad de Liquidación
            </span>
          </div>
        </section>

      </main>
    </div>
  );
}
