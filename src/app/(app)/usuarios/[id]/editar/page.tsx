import { forbidden, notFound, redirect } from "next/navigation";

import { UsuarioForm } from "@/app/(app)/usuarios/usuario-form";
import { auth } from "@/lib/auth";
import { updateUsuario } from "@/lib/usuarios/actions";
import { canUpdateUsuario } from "@/lib/usuarios/permissions";
import { getUsuarioById } from "@/lib/usuarios/queries";

export default async function EditarUsuarioPage({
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
  const usuario = await getUsuarioById(id);
  if (!usuario) {
    notFound();
    return null;
  }

  if (!canUpdateUsuario(session.user.rol, usuario.rol, usuario.rol)) {
    forbidden();
  }

  const action = updateUsuario.bind(null, id);

  return (
    <UsuarioForm
      mode="edit"
      title={`Editar ${usuario.nombre}`}
      description="Actualiza la información del usuario."
      action={action}
      submitLabel="Guardar cambios"
      defaults={{
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
        activo: usuario.activo,
      }}
    />
  );
}
