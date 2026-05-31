import Link from "next/link";
import { forbidden, redirect } from "next/navigation";

import { PagoForm } from "@/app/(app)/pagos/pago-form";
import { auth } from "@/lib/auth";
import { createPago } from "@/lib/pagos/actions";
import { canCreatePago } from "@/lib/pagos/permissions";
import { getPagoFormCatalogs } from "@/lib/pagos/queries";

export const dynamic = "force-dynamic";

export default async function NuevoPagoPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  if (!canCreatePago(session.user.rol)) {
    forbidden();
  }

  const catalogs = await getPagoFormCatalogs(session.user);

  if (catalogs.contratos.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Nuevo pago</h1>
          <p className="mt-1 text-sm text-gray-500">Debes tener contratos elegibles para registrar pagos.</p>
        </div>

        <div className="rounded-xl border border-dashed border-amber-300 bg-white p-6">
          <p className="text-lg font-semibold text-gray-900">No hay contratos elegibles</p>
          <p className="mt-1 text-sm text-gray-600">
            Solo se permiten pagos para contratos en estado ACTIVO o EN_RENOVACION.
          </p>
          <Link
            href="/pagos"
            className="mt-4 inline-flex rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            Volver al listado
          </Link>
        </div>
      </div>
    );
  }

  return (
    <PagoForm
      title="Nuevo pago"
      description="Registra un pago manual para un contrato elegible."
      submitLabel="Guardar pago"
      action={createPago}
      contratos={catalogs.contratos}
    />
  );
}
