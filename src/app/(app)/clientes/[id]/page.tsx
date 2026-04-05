import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ClienteCard } from "@/components/clientes/ClienteCard";
import { auth } from "@/lib/auth";
import { canDeleteCliente, canEditCliente } from "@/lib/clientes/permissions";
import { getClienteById } from "@/lib/clientes/queries";

export default async function ClienteDetallePage({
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

  const puedeEditar = await canEditCliente(session.user.id, id, session.user.rol);
  const puedeEliminar = canDeleteCliente(session.user.rol);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/clientes"
          className="inline-flex rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
        >
          Volver
        </Link>

        {puedeEditar ? (
          <Link
            href={`/clientes/${id}/editar`}
            className="inline-flex rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Editar
          </Link>
        ) : null}

        {puedeEliminar ? (
          <p className="text-xs text-gray-500">La eliminación se realiza desde acciones de servidor.</p>
        ) : null}
      </div>

      <ClienteCard
        cliente={{
          id: cliente.id,
          nombre: cliente.nombre,
          tipo: cliente.tipo,
          cedula: cliente.cedula,
          rnc: cliente.rnc,
          telefono: cliente.telefono,
          email: cliente.email,
          direccion: cliente.direccion,
          notas: cliente.notas,
          propietario: cliente.propietario,
          inquilino: cliente.inquilino,
          _count: cliente._count,
          casos: cliente.casos,
        }}
      />
    </div>
  );
}
