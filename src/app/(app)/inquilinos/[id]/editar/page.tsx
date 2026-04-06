import { forbidden, notFound, redirect } from "next/navigation";

import { InquilinoForm } from "@/app/(app)/inquilinos/inquilino-form";
import { auth } from "@/lib/auth";
import { updateInquilino } from "@/lib/inquilinos/actions";
import { canUpdateInquilino } from "@/lib/inquilinos/permissions";
import { getInquilinoById } from "@/lib/inquilinos/queries";

export default async function EditarInquilinoPage({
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
  const inquilino = await getInquilinoById(id);
  if (!inquilino) {
    notFound();
    return null;
  }

  if (!canUpdateInquilino(session.user.rol)) {
    forbidden();
  }

  const action = updateInquilino.bind(null, id);

  return (
    <InquilinoForm
      mode="edit"
      title={`Editar ${inquilino.nombre}`}
      description="Actualiza la información del inquilino."
      action={action}
      submitLabel="Guardar cambios"
      defaults={{
        nombre: inquilino.nombre,
        cedula: inquilino.cedula,
        telefono: inquilino.telefono,
        email: inquilino.email,
        direccion: inquilino.direccion,
        trabajo: inquilino.trabajo,
        notas: inquilino.notas,
      }}
    />
  );
}
