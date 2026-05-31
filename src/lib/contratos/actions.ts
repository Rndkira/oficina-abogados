"use server";

import { EstadoContrato, EstadoPropiedad, Prisma, Rol } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { forbidden, redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import {
  canCreateContrato,
  canUpdateContrato,
  isAdminRole,
  resolveAbogadoIdForSave,
} from "@/lib/contratos/permissions";
import {
  getAssignablePropiedadByIdForUser,
  getContratoByIdForUser,
  hasPropiedadActiveContract,
  isContratoNumeroAvailable,
} from "@/lib/contratos/queries";
import { contratoCreateSchema, contratoUpdateSchema } from "@/lib/contratos/schemas";
import type { ContratoActionState, ContratoField } from "@/lib/contratos/types";
import { prisma } from "@/lib/prisma";

const ACTIVE_CONTRACT_STATES: EstadoContrato[] = ["ACTIVO", "EN_RENOVACION"];

function mapFieldErrors(error: { flatten: () => { fieldErrors: Record<string, string[]> } }) {
  const flattened = error.flatten().fieldErrors;
  const result: Partial<Record<ContratoField, string>> = {};

  (Object.keys(flattened) as ContratoField[]).forEach((field) => {
    const message = flattened[field]?.[0];
    if (message) {
      result[field] = message;
    }
  });

  return result;
}

function readPayload(formData: FormData) {
  return {
    numero: formData.get("numero"),
    estado: formData.get("estado"),
    fechaInicio: formData.get("fechaInicio"),
    fechaFin: formData.get("fechaFin"),
    montoArriendo: formData.get("montoArriendo"),
    comisionPct: formData.get("comisionPct"),
    deposito: formData.get("deposito"),
    clausulas: formData.get("clausulas"),
    propiedadId: formData.get("propiedadId"),
    inquilinoId: formData.get("inquilinoId"),
    abogadoId: formData.get("abogadoId"),
  };
}

function normalizeOptional(value?: string | null): string | null {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

function resolvePropiedadEstadoByContracts(totalActiveContracts: number): EstadoPropiedad {
  return totalActiveContracts > 0 ? "ARRENDADA" : "DISPONIBLE";
}

async function syncPropiedadEstado(tx: Prisma.TransactionClient, propiedadId: string) {
  const activeCount = await tx.contrato.count({
    where: {
      propiedadId,
      estado: {
        in: ACTIVE_CONTRACT_STATES,
      },
    },
  });

  await tx.propiedad.update({
    where: { id: propiedadId },
    data: {
      estado: resolvePropiedadEstadoByContracts(activeCount),
    },
  });
}

function mapPrismaCreateOrUpdateError(error: unknown): ContratoActionState {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    const target = Array.isArray(error.meta?.target) ? error.meta.target : [];
    if (target.includes("numero")) {
      return { fieldErrors: { numero: "El número de contrato ya está registrado." } };
    }
  }

  return { error: "No se pudo guardar el contrato. Intenta nuevamente." };
}

async function validateCommonReferences(
  user: { id: string; rol: Rol; nombre?: string },
  data: {
    propiedadId: string;
    inquilinoId: string;
    abogadoId: string;
    numero: string;
  },
  currentContratoId?: string
): Promise<ContratoActionState | null> {
  const propiedad = await getAssignablePropiedadByIdForUser(data.propiedadId, user);
  if (!propiedad) {
    return { fieldErrors: { propiedadId: "La propiedad seleccionada no existe o no está disponible para tu usuario." } };
  }

  const inquilino = await prisma.inquilino.findUnique({
    where: { id: data.inquilinoId },
    select: { id: true },
  });

  if (!inquilino) {
    return { fieldErrors: { inquilinoId: "El inquilino seleccionado no existe." } };
  }

  if (isAdminRole(user.rol)) {
    const abogado = await prisma.usuario.findUnique({
      where: { id: data.abogadoId },
      select: { id: true, activo: true },
    });

    if (!abogado?.activo) {
      return { fieldErrors: { abogadoId: "El abogado seleccionado no existe o está inactivo." } };
    }
  }

  if (!(await isContratoNumeroAvailable(data.numero, currentContratoId))) {
    return { fieldErrors: { numero: "El número de contrato ya está registrado." } };
  }

  if (await hasPropiedadActiveContract(data.propiedadId, currentContratoId)) {
    return {
      fieldErrors: {
        propiedadId: "La propiedad ya tiene un contrato activo o en renovación.",
      },
    };
  }

  return null;
}

export async function createContrato(
  _prevState: ContratoActionState,
  formData: FormData
): Promise<ContratoActionState> {
  const session = await auth();
  if (!session?.user) {
    forbidden();
  }

  if (!canCreateContrato(session.user.rol)) {
    forbidden();
  }

  const parsed = contratoCreateSchema.safeParse(readPayload(formData));
  if (!parsed.success) {
    return { fieldErrors: mapFieldErrors(parsed.error) };
  }

  const abogadoId = resolveAbogadoIdForSave(session.user, parsed.data.abogadoId);
  if (!abogadoId) {
    return { fieldErrors: { abogadoId: "Debes seleccionar un abogado responsable." } };
  }

  const contractData = {
    ...parsed.data,
    numero: normalizeOptional(parsed.data.numero) ?? parsed.data.numero,
    abogadoId,
  };

  const referencesError = await validateCommonReferences(session.user, contractData);
  if (referencesError) {
    return referencesError;
  }

  let createdId: string;
  try {
    createdId = await prisma.$transaction(async (tx) => {
      const created = await tx.contrato.create({
        data: {
          numero: contractData.numero,
          estado: contractData.estado,
          fechaInicio: contractData.fechaInicio,
          fechaFin: contractData.fechaFin,
          montoArriendo: contractData.montoArriendo,
          comisionPct: contractData.comisionPct,
          deposito: contractData.deposito,
          clausulas: contractData.clausulas,
          propiedadId: contractData.propiedadId,
          inquilinoId: contractData.inquilinoId,
          abogadoId: contractData.abogadoId,
        },
        select: { id: true },
      });

      await syncPropiedadEstado(tx, contractData.propiedadId);

      return created.id;
    });

    revalidatePath("/contratos");
    revalidatePath(`/propiedades/${contractData.propiedadId}`);
  } catch (error) {
    return mapPrismaCreateOrUpdateError(error);
  }

  redirect(`/contratos/${createdId}`);
}

export async function updateContrato(
  contratoId: string,
  _prevState: ContratoActionState,
  formData: FormData
): Promise<ContratoActionState> {
  const session = await auth();
  if (!session?.user) {
    forbidden();
  }

  if (!canUpdateContrato(session.user.rol)) {
    forbidden();
  }

  const existing = await getContratoByIdForUser(contratoId, session.user);
  if (!existing) {
    return { error: "El contrato no existe o no tienes permiso para editarlo." };
  }

  const parsed = contratoUpdateSchema.safeParse({
    id: contratoId,
    ...readPayload(formData),
  });

  if (!parsed.success) {
    return { fieldErrors: mapFieldErrors(parsed.error) };
  }

  const abogadoId = resolveAbogadoIdForSave(session.user, parsed.data.abogadoId);
  if (!abogadoId) {
    return { fieldErrors: { abogadoId: "Debes seleccionar un abogado responsable." } };
  }

  const contractData = {
    ...parsed.data,
    numero: normalizeOptional(parsed.data.numero) ?? parsed.data.numero,
    abogadoId,
  };

  const referencesError = await validateCommonReferences(session.user, contractData, contratoId);
  if (referencesError) {
    return referencesError;
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.contrato.update({
        where: { id: contratoId },
        data: {
          numero: contractData.numero,
          estado: contractData.estado,
          fechaInicio: contractData.fechaInicio,
          fechaFin: contractData.fechaFin,
          montoArriendo: contractData.montoArriendo,
          comisionPct: contractData.comisionPct,
          deposito: contractData.deposito,
          clausulas: contractData.clausulas,
          propiedadId: contractData.propiedadId,
          inquilinoId: contractData.inquilinoId,
          abogadoId: contractData.abogadoId,
        },
      });

      await syncPropiedadEstado(tx, contractData.propiedadId);

      if (existing.propiedad.id !== contractData.propiedadId) {
        await syncPropiedadEstado(tx, existing.propiedad.id);
      }
    });

    revalidatePath("/contratos");
    revalidatePath(`/contratos/${contratoId}`);
    revalidatePath(`/propiedades/${existing.propiedad.id}`);
    if (existing.propiedad.id !== contractData.propiedadId) {
      revalidatePath(`/propiedades/${contractData.propiedadId}`);
    }
  } catch (error) {
    return mapPrismaCreateOrUpdateError(error);
  }

  redirect(`/contratos/${contratoId}`);
}
