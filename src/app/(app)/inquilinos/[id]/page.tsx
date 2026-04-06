import Link from "next/link";
import { forbidden, notFound, redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { canDeleteInquilino, canReadInquilinos, canUpdateInquilino } from "@/lib/inquilinos/permissions";
import { getInquilinoById } from "@/lib/inquilinos/queries";

export default async function InquilinoDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  if (!canReadInquilinos(session.user.rol)) {
    forbidden();
  }

  const { id } = await params;
  const inquilino = await getInquilinoById(id);

  if (!inquilino) {
    notFound();
    return null;
  }

  const puedeEditar = canUpdateInquilino(session.user.rol);
  const puedeEliminar = canDeleteInquilino(session.user.rol);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/inquilinos"
          className="inline-flex rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
        >
          Volver
        </Link>

        {puedeEditar ? (
          <Link
            href={`/inquilinos/${id}/editar`}
            className="inline-flex rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Editar
          </Link>
        ) : null}

        {puedeEliminar ? (
          <p className="text-xs text-gray-500">La eliminación se realiza desde acciones de servidor.</p>
        ) : null}
      </div>

      <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
        <h1 className="text-2xl font-bold text-gray-900">{inquilino.nombre}</h1>

        <dl className="grid gap-3 md:grid-cols-2">
          <div>
            <dt className="text-xs uppercase text-gray-500">Cédula</dt>
            <dd className="text-sm text-gray-900">{inquilino.cedula ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Email</dt>
            <dd className="text-sm text-gray-900">{inquilino.email ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Teléfono</dt>
            <dd className="text-sm text-gray-900">{inquilino.telefono ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Contratos</dt>
            <dd className="text-sm text-gray-900">{inquilino._count.contratos}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
