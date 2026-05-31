import Link from "next/link";
import { redirect } from "next/navigation";
import { createPropiedadAction } from "@/app/(app)/propiedades/actions";
import { PropiedadForm } from "@/app/(app)/propiedades/propiedad-form";
import { auth } from "@/lib/auth";
import { getPropiedadFormCatalogs } from "@/lib/propiedades/queries";

export const dynamic = "force-dynamic";

export default async function NuevaPropiedadPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  const catalogs = await getPropiedadFormCatalogs(session.user);

  if (catalogs.propietarios.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Nueva propiedad</h1>
          <p className="text-sm text-gray-500 mt-1">Debes registrar al menos un propietario antes de crear propiedades.</p>
        </div>

        <div className="bg-white rounded-xl border border-dashed border-amber-300 p-6">
          <p className="text-lg font-semibold text-gray-900">No hay propietarios disponibles</p>
          <p className="text-sm text-gray-600 mt-1">Crea un propietario y vuelve para registrar la propiedad.</p>
          <Link
            href="/propiedades"
            className="inline-flex mt-4 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            Volver al listado
          </Link>
        </div>
      </div>
    );
  }

  return (
    <PropiedadForm
      title="Nueva propiedad"
      description="Completa los datos para registrar una nueva propiedad en el sistema."
      action={createPropiedadAction}
      propietarios={catalogs.propietarios}
      abogados={catalogs.abogados}
      puedeElegirAbogado={catalogs.puedeElegirAbogado}
      submitLabel="Guardar propiedad"
    />
  );
}
