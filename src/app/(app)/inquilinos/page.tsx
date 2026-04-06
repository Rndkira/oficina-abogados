import Link from "next/link";
import { forbidden, redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { canCreateInquilino, canReadInquilinos } from "@/lib/inquilinos/permissions";
import { getInquilinos } from "@/lib/inquilinos/queries";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const DEFAULT_PAGE_SIZE = 10;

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

export default async function InquilinosPage({
  searchParams,
}: {
  searchParams?: SearchParams;
} = {}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  if (!canReadInquilinos(session.user.rol)) {
    forbidden();
  }

  const query = searchParams ? await searchParams : {};
  const filters = {
    search: typeof query.search === "string" ? query.search.trim() : undefined,
    page: parsePositiveInt(query.page, 1),
    pageSize: DEFAULT_PAGE_SIZE,
  };

  const { inquilinos, total, page, pageSize } = await getInquilinos(filters);
  const puedeCrear = canCreateInquilino(session.user.rol);
  const totalPages = total > 0 ? Math.ceil(total / pageSize) : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inquilinos</h1>
          <p className="mt-1 text-sm text-gray-500">Gestión de inquilinos y contratos activos.</p>
        </div>

        {puedeCrear ? (
          <Link
            href="/inquilinos/nuevo"
            className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            Nuevo inquilino
          </Link>
        ) : null}
      </div>

      <form method="get" className="grid gap-3 rounded-xl border border-gray-200 bg-white p-4 md:grid-cols-3">
        <input
          name="search"
          defaultValue={filters.search ?? ""}
          placeholder="Buscar por nombre, cédula o email"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />

        <button
          type="submit"
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
        >
          Filtrar
        </button>
      </form>

      {inquilinos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
          <p className="text-lg font-semibold text-gray-900">No hay inquilinos para mostrar</p>
          <p className="mt-1 text-sm text-gray-500">Ajusta los filtros o registra un nuevo inquilino.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Nombre</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Cédula</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Email</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Contratos</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {inquilinos.map((inquilino) => (
                  <tr key={inquilino.id}>
                    <td className="px-4 py-3 text-sm text-gray-900">{inquilino.nombre}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{inquilino.cedula ?? "—"}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{inquilino.email ?? "—"}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{inquilino._count.contratos}</td>
                    <td className="px-4 py-3 text-sm">
                      <Link href={`/inquilinos/${inquilino.id}`} className="font-medium text-blue-600 hover:text-blue-700">
                        Ver detalle
                      </Link>
                    </td>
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
