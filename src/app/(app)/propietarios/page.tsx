import Link from "next/link";
import { forbidden, redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { canCreatePropietario, canReadPropietarios } from "@/lib/propietarios/permissions";
import { getPropietarios } from "@/lib/propietarios/queries";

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

export default async function PropietariosPage({
  searchParams,
}: {
  searchParams?: SearchParams;
} = {}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  if (!canReadPropietarios(session.user.rol)) {
    forbidden();
  }

  const query = searchParams ? await searchParams : {};
  const filters = {
    search: typeof query.search === "string" ? query.search.trim() : undefined,
    page: parsePositiveInt(query.page, 1),
    pageSize: DEFAULT_PAGE_SIZE,
  };

  const { propietarios, total, page, pageSize } = await getPropietarios(filters);
  const puedeCrear = canCreatePropietario(session.user.rol);
  const totalPages = total > 0 ? Math.ceil(total / pageSize) : 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Propietarios</h1>
          <p className="mt-1 text-sm text-gray-500">Gestión de propietarios y sus propiedades asociadas.</p>
        </div>

        {puedeCrear ? (
          <Link
            href="/propietarios/nuevo"
            className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            Nuevo propietario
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

      {propietarios.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
          <p className="text-lg font-semibold text-gray-900">No hay propietarios para mostrar</p>
          <p className="mt-1 text-sm text-gray-500">Ajusta los filtros o registra un nuevo propietario.</p>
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
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
                    Propiedades
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {propietarios.map((propietario) => (
                  <tr key={propietario.id}>
                    <td className="px-4 py-3 text-sm text-gray-900">{propietario.nombre}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{propietario.cedula ?? "—"}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{propietario.email ?? "—"}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{propietario._count.propiedades}</td>
                    <td className="px-4 py-3 text-sm">
                      <Link href={`/propietarios/${propietario.id}`} className="font-medium text-blue-600 hover:text-blue-700">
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
