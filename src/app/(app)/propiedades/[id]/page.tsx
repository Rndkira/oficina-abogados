import { notFound, redirect } from "next/navigation";
import { updatePropiedadAction } from "@/app/(app)/propiedades/actions";
import { PropiedadForm } from "@/app/(app)/propiedades/propiedad-form";
import { auth } from "@/lib/auth";
import { getPropiedadDetalleForUser, getPropiedadFormCatalogs } from "@/lib/propiedades/queries";

export const dynamic = "force-dynamic";

export default async function PropiedadDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  const { id } = await params;
  const [propiedad, catalogs] = await Promise.all([
    getPropiedadDetalleForUser(id, session.user),
    getPropiedadFormCatalogs(session.user),
  ]);

  if (!propiedad) {
    notFound();
    return null;
  }

  const action = updatePropiedadAction.bind(null, id);

  return (
    <PropiedadForm
      title={propiedad.nombre}
      description="Edita la información principal de la propiedad."
      action={action}
      propietarios={catalogs.propietarios}
      abogados={catalogs.abogados}
      puedeElegirAbogado={catalogs.puedeElegirAbogado}
      submitLabel="Guardar cambios"
      defaults={{
        nombre: propiedad.nombre,
        tipo: propiedad.tipo,
        estado: propiedad.estado,
        direccion: propiedad.direccion,
        sector: propiedad.sector,
        ciudad: propiedad.ciudad,
        descripcion: propiedad.descripcion,
        metrosCuadrados: propiedad.metrosCuadrados,
        habitaciones: propiedad.habitaciones,
        banos: propiedad.banos,
        comisionPct: propiedad.comisionPct,
        propietarioId: propiedad.propietario.id,
        abogadoId: propiedad.abogado.id,
      }}
    />
  );
}
