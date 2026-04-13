import { forbidden, redirect } from "next/navigation";

import { UsuarioForm } from "@/app/(app)/usuarios/usuario-form";
import { auth } from "@/lib/auth";
import { createUsuario } from "@/lib/usuarios/actions";
import { canCreateUsuario } from "@/lib/usuarios/permissions";

export default async function NuevoUsuarioPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  if (!canCreateUsuario(session.user.rol)) {
    forbidden();
  }

  return (
    <UsuarioForm
      mode="create"
      title="Nuevo usuario"
      description="Registra una nueva cuenta para el equipo interno."
      action={createUsuario}
      submitLabel="Guardar usuario"
      defaults={{
        activo: true,
      }}
    />
  );
}
