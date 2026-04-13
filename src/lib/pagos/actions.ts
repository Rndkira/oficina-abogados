"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { forbidden, redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { canCreatePago } from "@/lib/pagos/permissions";
import { existsPagoDuplicate, getEligibleContratoByIdForUser } from "@/lib/pagos/queries";
import { pagoCreateSchema } from "@/lib/pagos/schemas";
import type { PagoActionState, PagoField } from "@/lib/pagos/types";
import { prisma } from "@/lib/prisma";

function mapFieldErrors(error: { flatten: () => { fieldErrors: Record<string, string[]> } }) {
  const flattened = error.flatten().fieldErrors;
  const result: Partial<Record<PagoField, string>> = {};

  (Object.keys(flattened) as PagoField[]).forEach((field) => {
    const message = flattened[field]?.[0];
    if (message) {
      result[field] = message;
    }
  });

  return result;
}

function readPayload(formData: FormData) {
  return {
    contratoId: formData.get("contratoId"),
    mes: formData.get("mes"),
    anio: formData.get("anio"),
    fechaVencimiento: formData.get("fechaVencimiento"),
    fechaPago: formData.get("fechaPago"),
    estado: formData.get("estado"),
    notas: formData.get("notas"),
    recibo: formData.get("recibo"),
  };
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function calculatePaymentAmounts(montoArriendo: number, comisionPct: number) {
  const montoBruto = roundMoney(montoArriendo);
  const comisionOficina = roundMoney((montoBruto * comisionPct) / 100);
  const montoNeto = roundMoney(montoBruto - comisionOficina);

  return {
    montoBruto,
    comisionOficina,
    montoNeto,
  };
}

function mapPrismaCreateError(error: unknown): PagoActionState {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return {
      fieldErrors: {
        contratoId: "Ya existe un pago para el mismo contrato, mes y año.",
      },
    };
  }

  return { error: "No se pudo registrar el pago. Intenta nuevamente." };
}

export async function createPago(_prevState: PagoActionState, formData: FormData): Promise<PagoActionState> {
  const session = await auth();
  if (!session?.user) {
    forbidden();
  }

  if (!canCreatePago(session.user.rol)) {
    forbidden();
  }

  const parsed = pagoCreateSchema.safeParse(readPayload(formData));
  if (!parsed.success) {
    return { fieldErrors: mapFieldErrors(parsed.error) };
  }

  const contrato = await getEligibleContratoByIdForUser(parsed.data.contratoId, session.user);
  if (!contrato) {
    return {
      fieldErrors: {
        contratoId: "El contrato no existe, no es elegible o no tienes acceso.",
      },
    };
  }

  if (await existsPagoDuplicate(parsed.data.contratoId, parsed.data.mes, parsed.data.anio)) {
    return {
      fieldErrors: {
        contratoId: "Ya existe un pago para el mismo contrato, mes y año.",
      },
    };
  }

  const amounts = calculatePaymentAmounts(contrato.montoArriendo, contrato.comisionPct);

  try {
    await prisma.pago.create({
      data: {
        contratoId: parsed.data.contratoId,
        mes: parsed.data.mes,
        anio: parsed.data.anio,
        fechaVencimiento: parsed.data.fechaVencimiento,
        fechaPago: parsed.data.fechaPago,
        estado: parsed.data.estado,
        notas: parsed.data.notas,
        recibo: parsed.data.recibo,
        montoBruto: amounts.montoBruto,
        comisionOficina: amounts.comisionOficina,
        montoNeto: amounts.montoNeto,
      },
      select: { id: true },
    });

    revalidatePath("/pagos");
    revalidatePath(`/contratos/${parsed.data.contratoId}`);
    redirect("/pagos");
  } catch (error) {
    return mapPrismaCreateError(error);
  }
}
