import { forbidden, redirect } from "next/navigation";

import { InquilinoForm } from "@/app/(app)/inquilinos/inquilino-form";
import { auth } from "@/lib/auth";
import { createInquilino } from "@/lib/inquilinos/actions";
import { canCreateInquilino } from "@/lib/inquilinos/permissions";

export default async function NuevoInquilinoPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  if (!canCreateInquilino(session.user.rol)) {
    forbidden();
  }

  return (
    <InquilinoForm
      mode="create"
      title="Nuevo inquilino"
      description="Registra la información principal del inquilino."
      action={createInquilino}
      submitLabel="Guardar inquilino"
    />
  );
}
