import Link from "next/link";
import { EstadoPropiedad, TipoPropiedad } from "@prisma/client";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { listPropiedadesForUser, type PropiedadesFilters } from "@/lib/propiedades/queries";

const ESTADOS = new Set(Object.values(EstadoPropiedad));
const TIPOS = new Set(Object.values(TipoPropiedad));

function parseFilterValue<T extends string>(
  value: string | string[] | undefined,
  allowed: Set<T>
): T | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const normalized = value.trim() as T;
  if (!normalized || !allowed.has(normalized)) {
    return undefined;
  }

  return normalized;
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function PropiedadesPage({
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

  const filters: PropiedadesFilters = {
    estado: parseFilterValue(query.estado, ESTADOS),
    tipo: parseFilterValue(query.tipo, TIPOS),
    q: typeof query.q === "string" ? query.q.trim() : undefined,
  };

  const propiedades = await listPropiedadesForUser(session.user, filters);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Propiedades</h1>
          <p className="text-sm text-gray-500 mt-1">Gestión de casas, apartamentos, edificios y locales comerciales</p>
        </div>
        <Link
          href="/propiedades/nueva"
          className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 transition"
        >
          Nueva propiedad
        </Link>
      </div>

      <form className="bg-white rounded-xl border border-gray-200 p-4 grid gap-3 md:grid-cols-4" method="get">
        <input
          name="q"
          defaultValue={filters.q ?? ""}
          placeholder="Buscar por nombre o dirección"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />
        <select
          name="estado"
          defaultValue={filters.estado ?? ""}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">Todos los estados</option>
          {Object.values(EstadoPropiedad).map((estado) => (
            <option key={estado} value={estado}>
              {estado}
            </option>
          ))}
        </select>
        <select
          name="tipo"
          defaultValue={filters.tipo ?? ""}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
        >
          <option value="">Todos los tipos</option>
          {Object.values(TipoPropiedad).map((tipo) => (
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

      {propiedades.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-gray-300 py-14 px-6 text-center">
          <p className="text-lg font-semibold text-gray-900">No hay propiedades para mostrar</p>
          <p className="text-sm text-gray-500 mt-1">Ajusta los filtros o registra una nueva propiedad.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <ul className="divide-y divide-gray-100">
            {propiedades.map((propiedad) => (
              <li key={propiedad.id} className="p-4 sm:px-5 sm:py-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-gray-900">{propiedad.nombre}</p>
                    <p className="text-xs text-gray-500 mt-1">{propiedad.direccion}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {propiedad.tipo} · {propiedad.estado} · {propiedad.ciudad}
                    </p>
                  </div>
                  <div className="flex flex-col items-start gap-1 text-xs text-gray-600 sm:items-end">
                    <span>Propietario: {propiedad.propietario.nombre}</span>
                    <span>Abogado: {propiedad.abogado.nombre}</span>
                    <Link href={`/propiedades/${propiedad.id}`} className="text-blue-600 hover:text-blue-700 font-medium mt-1">
                      Ver detalle
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
