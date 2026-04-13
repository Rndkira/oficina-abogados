import Link from "next/link";
import { EstadoPago } from "@prisma/client";
import { forbidden, redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { canCreatePago, canReadPagos } from "@/lib/pagos/permissions";
import { getPagosForUser } from "@/lib/pagos/queries";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const DEFAULT_PAGE_SIZE = 10;
const ESTADOS = new Set(Object.values(EstadoPago));

function parsePositiveInt(value: string | string[] | undefined, fallback: number): number {
  if (typeof value !== "string") {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return fallback;
  }

  return parsed;
}

function parseEstado(value: string | string[] | undefined): EstadoPago | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = value.trim() as EstadoPago;
  if (!normalized || !ESTADOS.has(normalized)) {
    return undefined;
  }

  return normalized;
}

const currencyFormat = new Intl.NumberFormat("es-DO", {
  style: "currency",
  currency: "DOP",
  maximumFractionDigits: 2,
});

export default async function PagosPage({
  searchParams,
}: {
  searchParams?: SearchParams;
} = {}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  if (!canReadPagos(session.user.rol)) {
    forbidden();
  }

  const query = searchParams ? await searchParams : {};
  const filters = {
    search: typeof query.search === "string" ? query.search.trim() : undefined,
    estado: parseEstado(query.estado),
    page: parsePositiveInt(query.page, 1),
    pageSize: DEFAULT_PAGE_SIZE,
  };

  const { pagos, total, page, pageSize } = await getPagosForUser(session.user, filters);
  const totalPages = total > 0 ? Math.ceil(total / pageSize) : 1;
  const puedeCrear = canCreatePago(session.user.rol);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pagos</h1>
          <p className="mt-1 text-sm text-gray-500">
            Registro y seguimiento de pagos mensuales de contratos de arrendamiento.
          </p>
        </div>

        {puedeCrear ? (
          <Link
            href="/pagos/nuevo"
            className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            Nuevo pago
          </Link>
        ) : null}
      </div>

      <form method="get" className="grid gap-3 rounded-xl border border-gray-200 bg-white p-4 md:grid-cols-4">
        <input
          name="search"
          defaultValue={filters.search ?? ""}
          placeholder="Buscar por contrato, inquilino o propiedad"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm md:col-span-2"
        />

        <select
          name="estado"
          defaultValue={filters.estado ?? ""}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">Todos los estados</option>
          {Object.values(EstadoPago).map((estado) => (
            <option key={estado} value={estado}>
              {estado}
            </option>
          ))}
        </select>

        <button
          type="submit"
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
        >
          Filtrar
        </button>
      </form>

      {pagos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
          <p className="text-lg font-semibold text-gray-900">No hay pagos para mostrar</p>
          <p className="mt-1 text-sm text-gray-500">Ajusta los filtros o registra un nuevo pago manual.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Periodo</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Contrato</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Inquilino</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Propiedad</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Estado</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-600">Bruto</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-600">Comisión</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-600">Neto</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {pagos.map((pago) => (
                  <tr key={pago.id}>
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {String(pago.mes).padStart(2, "0")}/{pago.anio}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{pago.contrato.numero}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{pago.contrato.inquilino.nombre}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{pago.contrato.propiedad.nombre}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{pago.estado}</td>
                    <td className="px-4 py-3 text-right text-sm text-gray-600">{currencyFormat.format(pago.montoBruto)}</td>
                    <td className="px-4 py-3 text-right text-sm text-gray-600">{currencyFormat.format(pago.comisionOficina)}</td>
                    <td className="px-4 py-3 text-right text-sm font-medium text-gray-900">{currencyFormat.format(pago.montoNeto)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-600">
            Página {page} de {totalPages} · Total: {total}
          </p>
        </div>
      )}
    </div>
  );
}
