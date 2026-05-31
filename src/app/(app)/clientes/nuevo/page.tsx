export const dynamic = "force-dynamic";

import { forbidden, redirect } from "next/navigation";
import { crearCliente } from "@/app/(app)/clientes/actions";
import { ClienteForm } from "@/components/clientes/ClienteForm";
import { auth } from "@/lib/auth";
import { canCreateCliente } from "@/lib/clientes/permissions";
import { getClienteFormCatalogs } from "@/lib/clientes/queries";

export default async function NuevoClientePage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  if (!canCreateCliente(session.user.rol)) {
    forbidden();
    return null;
  }

  const catalogs = await getClienteFormCatalogs();

  return (
    <ClienteForm
      mode="create"
      title="Nuevo cliente"
      description="Registra la información principal del cliente legal."
      action={crearCliente}
      submitLabel="Guardar cliente"
      propietarios={catalogs.propietarios}
      inquilinos={catalogs.inquilinos}
    />
  );
}
