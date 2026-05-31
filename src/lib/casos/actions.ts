"use server";

import { Prisma, Rol } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { forbidden, redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import {
  canCreateCaso,
  canUpdateCaso,
  isAdminRole,
  resolveAbogadoIdForSave,
} from "@/lib/casos/permissions";
import {
  existsAbogadoActivoById,
  existsClienteById,
  getCasoByIdForUser,
  isCasoNumeroAvailable,
} from "@/lib/casos/queries";
import { casoCreateSchema, casoUpdateSchema } from "@/lib/casos/schemas";
import type { CasoActionState, CasoField } from "@/lib/casos/types";
import { prisma } from "@/lib/prisma";

function mapFieldErrors(error: { flatten: () => { fieldErrors: Record<string, string[]> } }) {
  const flattened = error.flatten().fieldErrors;
  const result: Partial<Record<CasoField, string>> = {};

  (Object.keys(flattened) as CasoField[]).forEach((field) => {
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
    titulo: formData.get("titulo"),
    tipo: formData.get("tipo"),
    estado: formData.get("estado"),
    descripcion: formData.get("descripcion"),
    tribunal: formData.get("tribunal"),
    expediente: formData.get("expediente"),
    fechaApertura: formData.get("fechaApertura"),
    fechaCierre: formData.get("fechaCierre"),
    notas: formData.get("notas"),
    clienteId: formData.get("clienteId"),
    abogadoId: formData.get("abogadoId"),
  };
}

function normalizeOptional(value?: string | null): string | null {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

function mapPrismaCreateOrUpdateError(error: unknown): CasoActionState {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    const target = Array.isArray(error.meta?.target) ? error.meta.target : [];
    if (target.includes("numero")) {
      return { fieldErrors: { numero: "El número de caso ya está registrado." } };
    }
  }

  return { error: "No se pudo guardar el caso. Intenta nuevamente." };
}

async function validateCommonReferences(
  user: { id: string; rol: Rol },
  data: {
    clienteId: string;
    abogadoId: string;
    numero: string;
  },
  currentCasoId?: string
): Promise<CasoActionState | null> {
  if (!(await existsClienteById(data.clienteId))) {
    return { fieldErrors: { clienteId: "El cliente seleccionado no existe." } };
  }

  if (isAdminRole(user.rol) && !(await existsAbogadoActivoById(data.abogadoId))) {
    return { fieldErrors: { abogadoId: "El abogado seleccionado no existe o está inactivo." } };
  }

  if (!(await isCasoNumeroAvailable(data.numero, currentCasoId))) {
    return { fieldErrors: { numero: "El número de caso ya está registrado." } };
  }

  return null;
}

export async function createCaso(_prevState: CasoActionState, formData: FormData): Promise<CasoActionState> {
  const session = await auth();
  if (!session?.user) {
    forbidden();
  }

  if (!canCreateCaso(session.user.rol)) {
    forbidden();
  }

  const parsed = casoCreateSchema.safeParse(readPayload(formData));
  if (!parsed.success) {
    return { fieldErrors: mapFieldErrors(parsed.error) };
  }

  const abogadoId = resolveAbogadoIdForSave(session.user, parsed.data.abogadoId);
  if (!abogadoId) {
    return { fieldErrors: { abogadoId: "Debes seleccionar un abogado responsable." } };
  }

  const casoData = {
    ...parsed.data,
    numero: normalizeOptional(parsed.data.numero) ?? parsed.data.numero,
    expediente: normalizeOptional(parsed.data.expediente),
    abogadoId,
  };

  const referencesError = await validateCommonReferences(session.user, casoData);
  if (referencesError) {
    return referencesError;
  }

  let createdId: string;
  try {
    const created = await prisma.caso.create({
      data: {
        numero: casoData.numero,
        titulo: casoData.titulo,
        tipo: casoData.tipo,
        estado: casoData.estado,
        descripcion: casoData.descripcion,
        tribunal: casoData.tribunal,
        expediente: casoData.expediente,
        fechaApertura: casoData.fechaApertura,
        fechaCierre: casoData.fechaCierre,
        notas: casoData.notas,
        clienteId: casoData.clienteId,
        abogadoId: casoData.abogadoId,
      },
      select: { id: true },
    });
    createdId = created.id;

    revalidatePath("/casos");
    revalidatePath(`/clientes/${casoData.clienteId}`);
  } catch (error) {
    return mapPrismaCreateOrUpdateError(error);
  }

  redirect(`/casos/${createdId}`);
}

export async function updateCaso(
  casoId: string,
  _prevState: CasoActionState,
  formData: FormData
): Promise<CasoActionState> {
  const session = await auth();
  if (!session?.user) {
    forbidden();
  }

  if (!canUpdateCaso(session.user.rol)) {
    forbidden();
  }

  const existing = await getCasoByIdForUser(casoId, session.user);
  if (!existing) {
    return { error: "El caso no existe o no tienes permiso para editarlo." };
  }

  const parsed = casoUpdateSchema.safeParse({
    id: casoId,
    ...readPayload(formData),
  });

  if (!parsed.success) {
    return { fieldErrors: mapFieldErrors(parsed.error) };
  }

  const abogadoId = resolveAbogadoIdForSave(session.user, parsed.data.abogadoId);
  if (!abogadoId) {
    return { fieldErrors: { abogadoId: "Debes seleccionar un abogado responsable." } };
  }

  const casoData = {
    ...parsed.data,
    numero: normalizeOptional(parsed.data.numero) ?? parsed.data.numero,
    expediente: normalizeOptional(parsed.data.expediente),
    abogadoId,
  };

  const referencesError = await validateCommonReferences(session.user, casoData, casoId);
  if (referencesError) {
    return referencesError;
  }

  try {
    await prisma.caso.update({
      where: { id: casoId },
      data: {
        numero: casoData.numero,
        titulo: casoData.titulo,
        tipo: casoData.tipo,
        estado: casoData.estado,
        descripcion: casoData.descripcion,
        tribunal: casoData.tribunal,
        expediente: casoData.expediente,
        fechaApertura: casoData.fechaApertura,
        fechaCierre: casoData.fechaCierre,
        notas: casoData.notas,
        clienteId: casoData.clienteId,
        abogadoId: casoData.abogadoId,
      },
    });

    revalidatePath("/casos");
    revalidatePath(`/casos/${casoId}`);
    revalidatePath(`/clientes/${casoData.clienteId}`);
  } catch (error) {
    return mapPrismaCreateOrUpdateError(error);
  }

  redirect(`/casos/${casoId}`);
}
