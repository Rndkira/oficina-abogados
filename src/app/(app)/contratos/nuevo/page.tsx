import Link from "next/link";
import { forbidden, redirect } from "next/navigation";

import { ContratoForm } from "@/app/(app)/contratos/contrato-form";
import { auth } from "@/lib/auth";
import { createContrato } from "@/lib/contratos/actions";
import { canCreateContrato } from "@/lib/contratos/permissions";
import { getContratoFormCatalogs } from "@/lib/contratos/queries";

export const dynamic = "force-dynamic";

export default async function NuevoContratoPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  if (!canCreateContrato(session.user.rol)) {
    forbidden();
  }

  const catalogs = await getContratoFormCatalogs(session.user);

  if (catalogs.propiedades.length === 0 || catalogs.inquilinos.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Nuevo contrato</h1>
          <p className="mt-1 text-sm text-gray-500">Debes tener propiedades e inquilinos para poder registrar contratos.</p>
        </div>

        <div className="rounded-xl border border-dashed border-amber-300 bg-white p-6">
          <p className="text-lg font-semibold text-gray-900">Faltan datos previos</p>
          <p className="mt-1 text-sm text-gray-600">
            Verifica que existan propiedades e inquilinos disponibles para crear el contrato.
          </p>
          <Link
            href="/contratos"
            className="mt-4 inline-flex rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            Volver al listado
          </Link>
        </div>
      </div>
    );
  }

  return (
    <ContratoForm
      mode="create"
      title="Nuevo contrato"
      description="Registra la información principal del contrato de arrendamiento."
      action={createContrato}
      propiedades={catalogs.propiedades}
      inquilinos={catalogs.inquilinos}
      abogados={catalogs.abogados}
      puedeElegirAbogado={catalogs.puedeElegirAbogado}
      submitLabel="Guardar contrato"
    />
  );
}
