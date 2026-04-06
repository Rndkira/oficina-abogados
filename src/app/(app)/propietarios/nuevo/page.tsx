import { forbidden, redirect } from "next/navigation";

import { PropietarioForm } from "@/app/(app)/propietarios/propietario-form";
import { auth } from "@/lib/auth";
import { createPropietario } from "@/lib/propietarios/actions";
import { canCreatePropietario } from "@/lib/propietarios/permissions";

export default async function NuevoPropietarioPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  if (!canCreatePropietario(session.user.rol)) {
    forbidden();
  }

  return (
    <PropietarioForm
      mode="create"
      title="Nuevo propietario"
      description="Registra la información principal del propietario."
      action={createPropietario}
      submitLabel="Guardar propietario"
    />
  );
}
