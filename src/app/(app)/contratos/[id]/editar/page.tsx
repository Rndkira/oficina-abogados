import { forbidden, notFound, redirect } from "next/navigation";

import { ContratoForm } from "@/app/(app)/contratos/contrato-form";
import { auth } from "@/lib/auth";
import { updateContrato } from "@/lib/contratos/actions";
import { canUpdateContrato } from "@/lib/contratos/permissions";
import { getContratoByIdForUser, getContratoFormCatalogs } from "@/lib/contratos/queries";

export const dynamic = "force-dynamic";

function toInputDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export default async function EditarContratoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
    return null;
  }

  if (!canUpdateContrato(session.user.rol)) {
    forbidden();
  }

  const { id } = await params;
  const [contrato, catalogs] = await Promise.all([
    getContratoByIdForUser(id, session.user),
    getContratoFormCatalogs(session.user),
  ]);

  if (!contrato) {
    notFound();
    return null;
  }

  const action = updateContrato.bind(null, id);

  return (
    <ContratoForm
      mode="edit"
      title={`Editar contrato ${contrato.numero}`}
      description="Actualiza la información principal del contrato."
      action={action}
      propiedades={catalogs.propiedades}
      inquilinos={catalogs.inquilinos}
      abogados={catalogs.abogados}
      puedeElegirAbogado={catalogs.puedeElegirAbogado}
      submitLabel="Guardar cambios"
      defaults={{
        numero: contrato.numero,
        estado: contrato.estado,
        fechaInicio: toInputDate(contrato.fechaInicio),
        fechaFin: toInputDate(contrato.fechaFin),
        montoArriendo: contrato.montoArriendo,
        comisionPct: contrato.comisionPct,
        deposito: contrato.deposito,
        clausulas: contrato.clausulas,
        propiedadId: contrato.propiedad.id,
        inquilinoId: contrato.inquilino.id,
        abogadoId: contrato.abogado.id,
      }}
    />
  );
}
