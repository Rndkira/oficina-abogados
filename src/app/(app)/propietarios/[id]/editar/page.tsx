import { forbidden, notFound, redirect } from "next/navigation";

import { PropietarioForm } from "@/app/(app)/propietarios/propietario-form";
import { auth } from "@/lib/auth";
import { updatePropietario } from "@/lib/propietarios/actions";
import { canUpdatePropietario } from "@/lib/propietarios/permissions";
import { getPropietarioById } from "@/lib/propietarios/queries";

export default async function EditarPropietarioPage({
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
  const propietario = await getPropietarioById(id);
  if (!propietario) {
    notFound();
    return null;
  }

  if (!canUpdatePropietario(session.user.rol)) {
    forbidden();
  }

  const action = updatePropietario.bind(null, id);

  return (
    <PropietarioForm
      mode="edit"
      title={`Editar ${propietario.nombre}`}
      description="Actualiza la información del propietario."
      action={action}
      submitLabel="Guardar cambios"
      defaults={{
        nombre: propietario.nombre,
        cedula: propietario.cedula,
        email: propietario.email,
        telefono: propietario.telefono,
        direccion: propietario.direccion,
        notas: propietario.notas,
      }}
    />
  );
}
