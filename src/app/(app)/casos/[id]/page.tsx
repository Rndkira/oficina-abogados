import Link from "next/link";
import { forbidden, notFound, redirect } from "next/navigation";
import { FileText } from "lucide-react";

import { auth } from "@/lib/auth";
import { canReadCasos, canUpdateCaso } from "@/lib/casos/permissions";
import { getCasoByIdForUser } from "@/lib/casos/queries";

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("es-DO", {
    dateStyle: "medium",
  }).format(value);
}

export default async function CasoDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  if (!canReadCasos(session.user.rol)) {
    forbidden();
  }

  const { id } = await params;
  const caso = await getCasoByIdForUser(id, session.user);

  if (!caso) {
    notFound();
    return null;
  }

  const puedeEditar = canUpdateCaso(session.user.rol);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/casos"
          className="inline-flex rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
        >
          Volver
        </Link>

        {puedeEditar ? (
          <Link
            href={`/casos/${id}/editar`}
            className="inline-flex rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Editar
          </Link>
        ) : null}

        <Link
          href={`/casos/${id}/reporte`}
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 dark:border-zinc-700 px-3 py-2 text-sm font-medium text-gray-700 dark:text-zinc-300 hover:bg-gray-100 dark:hover:bg-zinc-800 transition"
        >
          <FileText className="w-4 h-4 text-gray-500 dark:text-zinc-400" />
          Reporte de Caso (PDF)
        </Link>
      </div>


      <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
        <h1 className="text-2xl font-bold text-gray-900">Caso {caso.numero}</h1>
        <p className="text-sm text-gray-600">{caso.titulo}</p>

        <dl className="grid gap-3 md:grid-cols-2">
          <div>
            <dt className="text-xs uppercase text-gray-500">Tipo</dt>
            <dd className="text-sm text-gray-900">{caso.tipo}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Estado</dt>
            <dd className="text-sm text-gray-900">{caso.estado}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Cliente</dt>
            <dd className="text-sm text-gray-900">{caso.cliente.nombre}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Abogado responsable</dt>
            <dd className="text-sm text-gray-900">{caso.abogado.nombre}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Fecha apertura</dt>
            <dd className="text-sm text-gray-900">{formatDate(caso.fechaApertura)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Fecha cierre</dt>
            <dd className="text-sm text-gray-900">{caso.fechaCierre ? formatDate(caso.fechaCierre) : "—"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Expediente</dt>
            <dd className="text-sm text-gray-900">{caso.expediente ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Tribunal</dt>
            <dd className="text-sm text-gray-900">{caso.tribunal ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Audiencias</dt>
            <dd className="text-sm text-gray-900">{caso._count.audiencias}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Documentos</dt>
            <dd className="text-sm text-gray-900">{caso._count.documentos}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Honorarios</dt>
            <dd className="text-sm text-gray-900">{caso._count.honorarios}</dd>
          </div>
          <div className="md:col-span-2">
            <dt className="text-xs uppercase text-gray-500">Descripción</dt>
            <dd className="whitespace-pre-wrap text-sm text-gray-900">{caso.descripcion ?? "—"}</dd>
          </div>
          <div className="md:col-span-2">
            <dt className="text-xs uppercase text-gray-500">Notas</dt>
            <dd className="whitespace-pre-wrap text-sm text-gray-900">{caso.notas ?? "—"}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
