import Link from "next/link";
import { forbidden, redirect } from "next/navigation";

import { CasoForm } from "@/app/(app)/casos/caso-form";
import { auth } from "@/lib/auth";
import { createCaso } from "@/lib/casos/actions";
import { canCreateCaso } from "@/lib/casos/permissions";
import { getCasoFormCatalogs } from "@/lib/casos/queries";

export const dynamic = "force-dynamic";

export default async function NuevoCasoPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  if (!canCreateCaso(session.user.rol)) {
    forbidden();
  }

  const catalogs = await getCasoFormCatalogs(session.user);

  if (catalogs.clientes.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Nuevo caso</h1>
          <p className="mt-1 text-sm text-gray-500">Debes tener clientes legales para poder registrar casos.</p>
        </div>

        <div className="rounded-xl border border-dashed border-amber-300 bg-white p-6">
          <p className="text-lg font-semibold text-gray-900">Faltan datos previos</p>
          <p className="mt-1 text-sm text-gray-600">Verifica que existan clientes legales disponibles para crear el caso.</p>
          <Link
            href="/casos"
            className="mt-4 inline-flex rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            Volver al listado
          </Link>
        </div>
      </div>
    );
  }

  return (
    <CasoForm
      mode="create"
      title="Nuevo caso"
      description="Registra la información base del caso legal."
      action={createCaso}
      clientes={catalogs.clientes}
      abogados={catalogs.abogados}
      puedeElegirAbogado={catalogs.puedeElegirAbogado}
      submitLabel="Guardar caso"
    />
  );
}
