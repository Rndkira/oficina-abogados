import Link from "next/link";
import { TipoClienteLegal } from "@prisma/client";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { canCreateCliente } from "@/lib/clientes/permissions";
import { getClientes, type ClientesFilters } from "@/lib/clientes/queries";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const DEFAULT_PAGE_SIZE = 10;

const TIPOS = new Set(Object.values(TipoClienteLegal));

function parseTipo(value: string | string[] | undefined): TipoClienteLegal | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = value.trim() as TipoClienteLegal;
  if (!normalized || !TIPOS.has(normalized)) {
    return undefined;
  }

  return normalized;
}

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

export default async function ClientesPage({
  searchParams,
}: {
  searchParams?: SearchParams;
} = {}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  const query = searchParams ? await searchParams : {};
  const filters: ClientesFilters = {
    tipo: parseTipo(query.tipo),
    search: typeof query.search === "string" ? query.search.trim() : undefined,
    page: parsePositiveInt(query.page, 1),
    pageSize: DEFAULT_PAGE_SIZE,
  };

  const { clientes, total, page, pageSize } = await getClientes(filters);
  const puedeCrear = canCreateCliente(session.user.rol);
  const totalPages = total > 0 ? Math.ceil(total / pageSize) : 1;
  const hasPrev = page > 1;
  const hasNext = page < totalPages;

  function buildPageHref(targetPage: number) {
    const params = new URLSearchParams();

    if (filters.search) {
      params.set("search", filters.search);
    }
    if (filters.tipo) {
      params.set("tipo", filters.tipo);
    }
    if (targetPage > 1) {
      params.set("page", String(targetPage));
    }

    const queryString = params.toString();
    return queryString ? `/clientes?${queryString}` : "/clientes";
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Clientes</h1>
          <p className="mt-1 text-sm text-gray-500">Gestión de clientes legales y sus relaciones con casos y honorarios.</p>
        </div>

        {puedeCrear ? (
          <Link
            href="/clientes/nuevo"
            className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            Nuevo cliente
          </Link>
        ) : null}
      </div>

      <form method="get" className="grid gap-3 rounded-xl border border-gray-200 bg-white p-4 md:grid-cols-4">
        <input
          name="search"
          defaultValue={filters.search ?? ""}
          placeholder="Buscar por nombre, cédula o RNC"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
        <select
          name="tipo"
          defaultValue={filters.tipo ?? ""}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">Todos los tipos</option>
          {Object.values(TipoClienteLegal).map((tipo) => (
            <option key={tipo} value={tipo}>
              {tipo}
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

      {clientes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
          <p className="text-lg font-semibold text-gray-900">No hay clientes para mostrar</p>
          <p className="mt-1 text-sm text-gray-500">Ajusta los filtros o registra un nuevo cliente legal.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Cliente</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Documento</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Tipo</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Casos</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {clientes.map((cliente) => (
                  <tr key={cliente.id}>
                    <td className="px-4 py-3 text-sm text-gray-900">{cliente.nombre}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{cliente.cedula ?? cliente.rnc ?? "—"}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{cliente.tipo}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{cliente._count.casos}</td>
                    <td className="px-4 py-3 text-sm">
                      <Link href={`/clientes/${cliente.id}`} className="font-medium text-blue-600 hover:text-blue-700">
                        Ver detalle
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm">
            <p className="text-gray-600">
              Página {page} de {totalPages} · Total: {total}
            </p>
            <div className="flex items-center gap-2">
              {hasPrev ? (
                <Link
                  href={buildPageHref(page - 1)}
                  className="rounded-lg border border-gray-300 px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100"
                >
                  Anterior
                </Link>
              ) : (
                <span className="rounded-lg border border-gray-200 px-3 py-1.5 text-gray-400">Anterior</span>
              )}
              {hasNext ? (
                <Link
                  href={buildPageHref(page + 1)}
                  className="rounded-lg border border-gray-300 px-3 py-1.5 font-medium text-gray-700 hover:bg-gray-100"
                >
                  Siguiente
                </Link>
              ) : (
                <span className="rounded-lg border border-gray-200 px-3 py-1.5 text-gray-400">Siguiente</span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
