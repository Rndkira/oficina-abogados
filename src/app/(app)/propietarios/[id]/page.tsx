import Link from "next/link";
import { forbidden, notFound, redirect } from "next/navigation";
import { FileText } from "lucide-react";

import { auth } from "@/lib/auth";
import {
  canDeletePropietario,
  canReadPropietarios,
  canUpdatePropietario,
} from "@/lib/propietarios/permissions";
import { getPropietarioById } from "@/lib/propietarios/queries";

export default async function PropietarioDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  if (!canReadPropietarios(session.user.rol)) {
    forbidden();
  }

  const { id } = await params;
  const propietario = await getPropietarioById(id);

  if (!propietario) {
    notFound();
    return null;
  }

  const puedeEditar = canUpdatePropietario(session.user.rol);
  const puedeEliminar = canDeletePropietario(session.user.rol);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/propietarios"
          className="inline-flex rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
        >
          Volver
        </Link>

        {puedeEditar ? (
          <Link
            href={`/propietarios/${id}/editar`}
            className="inline-flex rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Editar
          </Link>
        ) : null}

        <Link
          href={`/propietarios/${id}/reporte`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 dark:border-zinc-700 px-3 py-2 text-sm font-medium text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition"
        >
          <FileText className="w-4 h-4 text-gray-500 dark:text-zinc-400" />
          Estado de Cuenta (PDF)
        </Link>


        {puedeEliminar ? (
          <p className="text-xs text-gray-500">La eliminación se realiza desde acciones de servidor.</p>
        ) : null}
      </div>

      <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
        <h1 className="text-2xl font-bold text-gray-900">{propietario.nombre}</h1>

        <dl className="grid gap-3 md:grid-cols-2">
          <div>
            <dt className="text-xs uppercase text-gray-500">Cédula</dt>
            <dd className="text-sm text-gray-900">{propietario.cedula ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Email</dt>
            <dd className="text-sm text-gray-900">{propietario.email ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Teléfono</dt>
            <dd className="text-sm text-gray-900">{propietario.telefono ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Propiedades</dt>
            <dd className="text-sm text-gray-900">{propietario._count.propiedades}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
