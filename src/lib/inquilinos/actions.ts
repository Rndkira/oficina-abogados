"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { forbidden, redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import {
  canCreateInquilino,
  canDeleteInquilino,
  canUpdateInquilino,
} from "@/lib/inquilinos/permissions";
import {
  getInquilinoById,
  hasInquilinoActiveContracts,
  isInquilinoCedulaAvailable,
} from "@/lib/inquilinos/queries";
import { inquilinoCreateSchema, inquilinoUpdateSchema } from "@/lib/inquilinos/schemas";
import type { InquilinoActionState, InquilinoField } from "@/lib/inquilinos/types";
import { prisma } from "@/lib/prisma";

function mapFieldErrors(error: { flatten: () => { fieldErrors: Record<string, string[]> } }) {
  const flattened = error.flatten().fieldErrors;
  const result: Partial<Record<InquilinoField, string>> = {};

  (Object.keys(flattened) as InquilinoField[]).forEach((field) => {
    const message = flattened[field]?.[0];
    if (message) {
      result[field] = message;
    }
  });

  return result;
}

function readPayload(formData: FormData) {
  return {
    nombre: formData.get("nombre"),
    cedula: formData.get("cedula"),
    telefono: formData.get("telefono"),
    email: formData.get("email"),
    direccion: formData.get("direccion"),
    trabajo: formData.get("trabajo"),
    notas: formData.get("notas"),
  };
}

function mapPrismaCreateOrUpdateError(error: unknown): InquilinoActionState {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    const target = Array.isArray(error.meta?.target) ? error.meta.target : [];
    if (target.includes("cedula")) {
      return { fieldErrors: { cedula: "La cédula ya está registrada." } };
    }
  }

  return { error: "No se pudo guardar el inquilino. Intenta nuevamente." };
}

export async function createInquilino(
  _prevState: InquilinoActionState,
  formData: FormData
): Promise<InquilinoActionState> {
  const session = await auth();
  if (!session?.user) {
    forbidden();
  }

  if (!canCreateInquilino(session.user.rol)) {
    forbidden();
  }

  const parsed = inquilinoCreateSchema.safeParse(readPayload(formData));
  if (!parsed.success) {
    return { fieldErrors: mapFieldErrors(parsed.error) };
  }

  if (!(await isInquilinoCedulaAvailable(parsed.data.cedula))) {
    return { fieldErrors: { cedula: "La cédula ya está registrada." } };
  }

  let createdId: string;
  try {
    const created = await prisma.inquilino.create({
      data: parsed.data as unknown as Prisma.InquilinoCreateInput,
      select: { id: true },
    });
    createdId = created.id;
    revalidatePath("/inquilinos");
  } catch (error) {
    return mapPrismaCreateOrUpdateError(error);
  }

  redirect(`/inquilinos/${createdId}`);
}

export async function updateInquilino(
  inquilinoId: string,
  _prevState: InquilinoActionState,
  formData: FormData
): Promise<InquilinoActionState> {
  const session = await auth();
  if (!session?.user) {
    forbidden();
  }

  const existing = await getInquilinoById(inquilinoId);
  if (!existing) {
    return { error: "El inquilino no existe." };
  }

  if (!canUpdateInquilino(session.user.rol)) {
    forbidden();
  }

  const parsed = inquilinoUpdateSchema.safeParse({
    id: inquilinoId,
    ...readPayload(formData),
  });

  if (!parsed.success) {
    return { fieldErrors: mapFieldErrors(parsed.error) };
  }

  if (!(await isInquilinoCedulaAvailable(parsed.data.cedula, inquilinoId))) {
    return { fieldErrors: { cedula: "La cédula ya está registrada." } };
  }

  try {
    await prisma.inquilino.update({
      where: { id: inquilinoId },
      data: {
        nombre: parsed.data.nombre,
        cedula: parsed.data.cedula,
        telefono: parsed.data.telefono,
        email: parsed.data.email,
        direccion: parsed.data.direccion,
        trabajo: parsed.data.trabajo,
        notas: parsed.data.notas,
      } as unknown as Prisma.InquilinoUpdateInput,
    });

    revalidatePath("/inquilinos");
    revalidatePath(`/inquilinos/${inquilinoId}`);
  } catch (error) {
    return mapPrismaCreateOrUpdateError(error);
  }

  redirect(`/inquilinos/${inquilinoId}`);
}

export async function deleteInquilino(
  inquilinoId: string,
  _prevState: InquilinoActionState,
  _formData: FormData
): Promise<InquilinoActionState> {
  const session = await auth();
  if (!session?.user) {
    forbidden();
  }

  if (!canDeleteInquilino(session.user.rol)) {
    forbidden();
  }

  if (await hasInquilinoActiveContracts(inquilinoId)) {
    return { error: "No se puede eliminar el inquilino porque tiene contratos activos." };
  }

  try {
    await prisma.inquilino.delete({ where: { id: inquilinoId } });
    revalidatePath("/inquilinos");
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2003") {
        return { error: "No se puede eliminar el inquilino porque tiene contratos activos." };
      }

      if (error.code === "P2025") {
        return { error: "El inquilino ya no existe." };
      }
    }

    return { error: "No se pudo eliminar el inquilino." };
  }

  redirect("/inquilinos");
}
