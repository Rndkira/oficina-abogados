import Link from "next/link";
import { forbidden, notFound, redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { canReadContratos, canUpdateContrato } from "@/lib/contratos/permissions";
import { getContratoByIdForUser } from "@/lib/contratos/queries";

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("es-DO", {
    dateStyle: "medium",
  }).format(value);
}

export default async function ContratoDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  if (!canReadContratos(session.user.rol)) {
    forbidden();
  }

  const { id } = await params;
  const contrato = await getContratoByIdForUser(id, session.user);

  if (!contrato) {
    notFound();
    return null;
  }

  const puedeEditar = canUpdateContrato(session.user.rol);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/contratos"
          className="inline-flex rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
        >
          Volver
        </Link>

        {puedeEditar ? (
          <Link
            href={`/contratos/${id}/editar`}
            className="inline-flex rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Editar
          </Link>
        ) : null}
      </div>

      <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
        <h1 className="text-2xl font-bold text-gray-900">Contrato {contrato.numero}</h1>

        <dl className="grid gap-3 md:grid-cols-2">
          <div>
            <dt className="text-xs uppercase text-gray-500">Estado</dt>
            <dd className="text-sm text-gray-900">{contrato.estado}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Abogado responsable</dt>
            <dd className="text-sm text-gray-900">{contrato.abogado.nombre}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Fecha inicio</dt>
            <dd className="text-sm text-gray-900">{formatDate(contrato.fechaInicio)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Fecha fin</dt>
            <dd className="text-sm text-gray-900">{formatDate(contrato.fechaFin)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Monto arriendo</dt>
            <dd className="text-sm text-gray-900">US$ {contrato.montoArriendo.toFixed(2)}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Comisión (%)</dt>
            <dd className="text-sm text-gray-900">{contrato.comisionPct.toFixed(2)}%</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Depósito</dt>
            <dd className="text-sm text-gray-900">
              {typeof contrato.deposito === "number" ? `US$ ${contrato.deposito.toFixed(2)}` : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Pagos asociados</dt>
            <dd className="text-sm text-gray-900">{contrato._count.pagos}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Propiedad</dt>
            <dd className="text-sm text-gray-900">{contrato.propiedad.nombre}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase text-gray-500">Inquilino</dt>
            <dd className="text-sm text-gray-900">{contrato.inquilino.nombre}</dd>
          </div>
          <div className="md:col-span-2">
            <dt className="text-xs uppercase text-gray-500">Cláusulas</dt>
            <dd className="text-sm text-gray-900 whitespace-pre-wrap">{contrato.clausulas ?? "—"}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
