import { EstadoCaso, TipoCaso } from "@prisma/client";
import Link from "next/link";
import { forbidden, redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { canCreateCaso, canReadCasos } from "@/lib/casos/permissions";
import { getCasosForUser } from "@/lib/casos/queries";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const DEFAULT_PAGE_SIZE = 10;
const ESTADOS = new Set(Object.values(EstadoCaso));
const TIPOS = new Set(Object.values(TipoCaso));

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

function parseEstado(value: string | string[] | undefined): EstadoCaso | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = value.trim() as EstadoCaso;
  if (!normalized || !ESTADOS.has(normalized)) {
    return undefined;
  }

  return normalized;
}

function parseTipo(value: string | string[] | undefined): TipoCaso | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = value.trim() as TipoCaso;
  if (!normalized || !TIPOS.has(normalized)) {
    return undefined;
  }

  return normalized;
}

export default async function CasosPage({
  searchParams,
}: {
  searchParams?: SearchParams;
} = {}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  if (!canReadCasos(session.user.rol)) {
    forbidden();
  }

  const query = searchParams ? await searchParams : {};
  const filters = {
    search: typeof query.search === "string" ? query.search.trim() : undefined,
    estado: parseEstado(query.estado),
    tipo: parseTipo(query.tipo),
    page: parsePositiveInt(query.page, 1),
    pageSize: DEFAULT_PAGE_SIZE,
  };

  const { casos, total, page, pageSize } = await getCasosForUser(session.user, filters);
  const totalPages = total > 0 ? Math.ceil(total / pageSize) : 1;
  const puedeCrear = canCreateCaso(session.user.rol);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Casos</h1>
          <p className="mt-1 text-sm text-gray-500">Gestión de casos legales y su avance por estado.</p>
        </div>

        {puedeCrear ? (
          <Link
            href="/casos/nuevo"
            className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            Nuevo caso
          </Link>
        ) : null}
      </div>

      <form method="get" className="grid gap-3 rounded-xl border border-gray-200 bg-white p-4 md:grid-cols-5">
        <input
          name="search"
          defaultValue={filters.search ?? ""}
          placeholder="Buscar por número, título, cliente o expediente"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm md:col-span-2"
        />

        <select
          name="estado"
          defaultValue={filters.estado ?? ""}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">Todos los estados</option>
          {Object.values(EstadoCaso).map((estado) => (
            <option key={estado} value={estado}>
              {estado}
            </option>
          ))}
        </select>

        <select name="tipo" defaultValue={filters.tipo ?? ""} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
          <option value="">Todos los tipos</option>
          {Object.values(TipoCaso).map((tipo) => (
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

      {casos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
          <p className="text-lg font-semibold text-gray-900">No hay casos para mostrar</p>
          <p className="mt-1 text-sm text-gray-500">Ajusta los filtros o registra un nuevo caso.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Número</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Título</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Cliente</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Expediente</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Tipo</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Estado</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Abogado</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {casos.map((caso) => (
                  <tr key={caso.id}>
                    <td className="px-4 py-3 text-sm text-gray-900">{caso.numero}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{caso.titulo}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{caso.cliente.nombre}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{caso.expediente ?? "—"}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{caso.tipo}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{caso.estado}</td>
                    <td className="px-4 py-3 text-sm text-gray-600">{caso.abogado.nombre}</td>
                    <td className="px-4 py-3 text-sm">
                      <Link href={`/casos/${caso.id}`} className="font-medium text-blue-600 hover:text-blue-700">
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
