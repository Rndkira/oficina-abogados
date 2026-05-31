import { forbidden, notFound, redirect } from "next/navigation";
import { actualizarCliente } from "@/app/(app)/clientes/actions";
import { ClienteForm } from "@/components/clientes/ClienteForm";
import { auth } from "@/lib/auth";
import { canEditCliente } from "@/lib/clientes/permissions";
import { getClienteById, getClienteFormCatalogs } from "@/lib/clientes/queries";

export const dynamic = "force-dynamic";

export default async function EditarClientePage({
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

  const cliente = await getClienteById(id);
  if (!cliente) {
    notFound();
    return null;
  }

  const canEdit = await canEditCliente(session.user.id, id, session.user.rol);
  if (!canEdit) {
    forbidden();
    return null;
  }

  const catalogs = await getClienteFormCatalogs();
  const propietarios = [...catalogs.propietarios];
  const inquilinos = [...catalogs.inquilinos];

  if (cliente.propietario && !propietarios.some((item) => item.id === cliente.propietario?.id)) {
    propietarios.unshift({ id: cliente.propietario.id, nombre: cliente.propietario.nombre });
  }

  if (cliente.inquilino && !inquilinos.some((item) => item.id === cliente.inquilino?.id)) {
    inquilinos.unshift({ id: cliente.inquilino.id, nombre: cliente.inquilino.nombre });
  }

  const action = actualizarCliente.bind(null, id);

  return (
    <ClienteForm
      mode="edit"
      title={`Editar ${cliente.nombre}`}
      description="Actualiza la información del cliente legal."
      action={action}
      submitLabel="Guardar cambios"
      propietarios={propietarios}
      inquilinos={inquilinos}
      defaults={{
        nombre: cliente.nombre,
        tipo: cliente.tipo,
        cedula: cliente.cedula,
        rnc: cliente.rnc,
        telefono: cliente.telefono,
        email: cliente.email,
        direccion: cliente.direccion,
        notas: cliente.notas,
        propietarioId: cliente.propietarioId,
        inquilinoId: cliente.inquilinoId,
      }}
    />
  );
}
