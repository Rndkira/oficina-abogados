import Link from "next/link";
import { Rol } from "@prisma/client";
import { forbidden, redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import {
  canCreateUsuario,
  canReadUsuarios,
  canToggleUsuarioActivo,
} from "@/lib/usuarios/permissions";
import { getUsuarios } from "@/lib/usuarios/queries";
import { setUsuarioActivo } from "@/lib/usuarios/actions";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const DEFAULT_PAGE_SIZE = 10;
const ROLES = new Set(Object.values(Rol));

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

function parseRol(value: string | string[] | undefined): Rol | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = value.trim() as Rol;
  if (!normalized || !ROLES.has(normalized)) {
    return undefined;
  }

  return normalized;
}

function parseActivo(value: string | string[] | undefined): boolean | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = value.trim().toLowerCase();
  if (normalized === "true") {
    return true;
  }

  if (normalized === "false") {
    return false;
  }

  return undefined;
}

export default async function UsuariosPage({
  searchParams,
}: {
  searchParams?: SearchParams;
} = {}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  if (!canReadUsuarios(session.user.rol)) {
    forbidden();
  }

  const query = searchParams ? await searchParams : {};
  const filters = {
    search: typeof query.search === "string" ? query.search.trim() : undefined,
    rol: parseRol(query.rol),
    activo: parseActivo(query.activo),
    page: parsePositiveInt(query.page, 1),
    pageSize: DEFAULT_PAGE_SIZE,
  };

  const { usuarios, total, page, pageSize } = await getUsuarios(filters);
  const totalPages = total > 0 ? Math.ceil(total / pageSize) : 1;
  const puedeCrear = canCreateUsuario(session.user.rol);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Usuarios</h1>
          <p className="mt-1 text-sm text-gray-500">Administración de cuentas internas y control de acceso.</p>
        </div>

        {puedeCrear ? (
          <Link
            href="/usuarios/nuevo"
            className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            Nuevo usuario
          </Link>
        ) : null}
      </div>

      <form method="get" className="grid gap-3 rounded-xl border border-gray-200 bg-white p-4 md:grid-cols-4">
        <input
          name="search"
          defaultValue={filters.search ?? ""}
          placeholder="Buscar por nombre o email"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm md:col-span-2"
        />

        <select name="rol" defaultValue={filters.rol ?? ""} className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm">
          <option value="">Todos los roles</option>
          {Object.values(Rol).map((rol) => (
            <option key={rol} value={rol}>
              {rol}
            </option>
          ))}
        </select>

        <select
          name="activo"
          defaultValue={typeof filters.activo === "boolean" ? String(filters.activo) : ""}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">Todos</option>
          <option value="true">Activos</option>
          <option value="false">Inactivos</option>
        </select>

        <button
          type="submit"
          className="md:col-span-4 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
        >
          Filtrar
        </button>
      </form>

      {usuarios.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
          <p className="text-lg font-semibold text-gray-900">No hay usuarios para mostrar</p>
          <p className="mt-1 text-sm text-gray-500">Ajusta los filtros o registra un nuevo usuario.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
            <table className="min-w-full divide-y divide-gray-100">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Nombre</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Email</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Rol</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Estado</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {usuarios.map((usuario) => {
                  const puedeCambiarEstado = canToggleUsuarioActivo(session.user.rol, usuario.rol);

                  return (
                    <tr key={usuario.id}>
                      <td className="px-4 py-3 text-sm text-gray-900">{usuario.nombre}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{usuario.email}</td>
                      <td className="px-4 py-3 text-sm text-gray-600">{usuario.rol}</td>
                      <td className="px-4 py-3 text-sm">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                            usuario.activo ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {usuario.activo ? "Activo" : "Inactivo"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div className="flex flex-wrap items-center gap-3">
                          <Link href={`/usuarios/${usuario.id}/editar`} className="font-medium text-blue-600 hover:text-blue-700">
                            Editar
                          </Link>

                          {puedeCambiarEstado ? (
                            <form action={setUsuarioActivo.bind(null, usuario.id, !usuario.activo)}>
                              <button type="submit" className="font-medium text-gray-700 hover:text-gray-900">
                                {usuario.activo ? "Desactivar" : "Activar"}
                              </button>
                            </form>
                          ) : (
                            <span className="text-xs text-gray-400">Sin permiso</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
