import { forbidden, notFound, redirect } from "next/navigation";

import { CasoForm } from "@/app/(app)/casos/caso-form";
import { auth } from "@/lib/auth";
import { updateCaso } from "@/lib/casos/actions";
import { canUpdateCaso } from "@/lib/casos/permissions";
import { getCasoByIdForUser, getCasoFormCatalogs } from "@/lib/casos/queries";

export const dynamic = "force-dynamic";

function toInputDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export default async function EditarCasoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  if (!canUpdateCaso(session.user.rol)) {
    forbidden();
  }

  const { id } = await params;
  const [caso, catalogs] = await Promise.all([getCasoByIdForUser(id, session.user), getCasoFormCatalogs(session.user)]);

  if (!caso) {
    notFound();
    return null;
  }

  const action = updateCaso.bind(null, id);

  return (
    <CasoForm
      mode="edit"
      title={`Editar caso ${caso.numero}`}
      description="Actualiza la información principal del caso."
      action={action}
      clientes={catalogs.clientes}
      abogados={catalogs.abogados}
      puedeElegirAbogado={catalogs.puedeElegirAbogado}
      submitLabel="Guardar cambios"
      defaults={{
        numero: caso.numero,
        titulo: caso.titulo,
        tipo: caso.tipo,
        estado: caso.estado,
        descripcion: caso.descripcion,
        tribunal: caso.tribunal,
        expediente: caso.expediente,
        fechaApertura: toInputDate(caso.fechaApertura),
        fechaCierre: caso.fechaCierre ? toInputDate(caso.fechaCierre) : null,
        notas: caso.notas,
        clienteId: caso.cliente.id,
        abogadoId: caso.abogado.id,
      }}
    />
  );
}
