"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { forbidden, redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import {
  canCreatePropietario,
  canDeletePropietario,
  canUpdatePropietario,
} from "@/lib/propietarios/permissions";
import {
  getPropietarioById,
  isPropietarioCedulaAvailable,
  isPropietarioDeletable,
  isPropietarioEmailAvailable,
} from "@/lib/propietarios/queries";
import { propietarioCreateSchema, propietarioUpdateSchema } from "@/lib/propietarios/schemas";
import type { PropietarioActionState, PropietarioField } from "@/lib/propietarios/types";
import { prisma } from "@/lib/prisma";

function mapFieldErrors(error: { flatten: () => { fieldErrors: Record<string, string[]> } }) {
  const flattened = error.flatten().fieldErrors;
  const result: Partial<Record<PropietarioField, string>> = {};

  (Object.keys(flattened) as PropietarioField[]).forEach((field) => {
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
    email: formData.get("email"),
    telefono: formData.get("telefono"),
    direccion: formData.get("direccion"),
    notas: formData.get("notas"),
  };
}

function mapPrismaCreateOrUpdateError(error: unknown): PropietarioActionState {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    const target = Array.isArray(error.meta?.target) ? error.meta.target : [];
    if (target.includes("cedula")) {
      return { fieldErrors: { cedula: "La cédula ya está registrada." } };
    }
    if (target.includes("email")) {
      return { fieldErrors: { email: "El email ya está registrado." } };
    }
  }

  return { error: "No se pudo guardar el propietario. Intenta nuevamente." };
}

export async function createPropietario(
  _prevState: PropietarioActionState,
  formData: FormData
): Promise<PropietarioActionState> {
  const session = await auth();
  if (!session?.user) {
    forbidden();
  }

  if (!canCreatePropietario(session.user.rol)) {
    forbidden();
  }

  const parsed = propietarioCreateSchema.safeParse(readPayload(formData));
  if (!parsed.success) {
    return { fieldErrors: mapFieldErrors(parsed.error) };
  }

  if (!(await isPropietarioCedulaAvailable(parsed.data.cedula))) {
    return { fieldErrors: { cedula: "La cédula ya está registrada." } };
  }

  if (!(await isPropietarioEmailAvailable(parsed.data.email))) {
    return { fieldErrors: { email: "El email ya está registrado." } };
  }

  let createdId: string;
  try {
    const created = await prisma.propietario.create({
      data: parsed.data as unknown as Prisma.PropietarioCreateInput,
      select: { id: true },
    });
    createdId = created.id;
    revalidatePath("/propietarios");
  } catch (error) {
    return mapPrismaCreateOrUpdateError(error);
  }

  redirect(`/propietarios/${createdId}`);
}

export async function updatePropietario(
  propietarioId: string,
  _prevState: PropietarioActionState,
  formData: FormData
): Promise<PropietarioActionState> {
  const session = await auth();
  if (!session?.user) {
    forbidden();
  }

  const existing = await getPropietarioById(propietarioId);
  if (!existing) {
    return { error: "El propietario no existe." };
  }

  if (!canUpdatePropietario(session.user.rol)) {
    forbidden();
  }

  const parsed = propietarioUpdateSchema.safeParse({
    id: propietarioId,
    ...readPayload(formData),
  });

  if (!parsed.success) {
    return { fieldErrors: mapFieldErrors(parsed.error) };
  }

  if (!(await isPropietarioCedulaAvailable(parsed.data.cedula, propietarioId))) {
    return { fieldErrors: { cedula: "La cédula ya está registrada." } };
  }

  if (!(await isPropietarioEmailAvailable(parsed.data.email, propietarioId))) {
    return { fieldErrors: { email: "El email ya está registrado." } };
  }

  try {
    await prisma.propietario.update({
      where: { id: propietarioId },
      data: {
        nombre: parsed.data.nombre,
        cedula: parsed.data.cedula,
        email: parsed.data.email,
        telefono: parsed.data.telefono,
        direccion: parsed.data.direccion,
        notas: parsed.data.notas,
      } as unknown as Prisma.PropietarioUpdateInput,
    });

    revalidatePath("/propietarios");
    revalidatePath(`/propietarios/${propietarioId}`);
  } catch (error) {
    return mapPrismaCreateOrUpdateError(error);
  }

  redirect(`/propietarios/${propietarioId}`);
}

export async function deletePropietario(
  propietarioId: string,
  _prevState: PropietarioActionState,
  _formData: FormData
): Promise<PropietarioActionState> {
  const session = await auth();
  if (!session?.user) {
    forbidden();
  }

  if (!canDeletePropietario(session.user.rol)) {
    forbidden();
  }

  if (!(await isPropietarioDeletable(propietarioId))) {
    return { error: "No se puede eliminar el propietario porque tiene propiedades asociadas." };
  }

  try {
    await prisma.propietario.delete({ where: { id: propietarioId } });
    revalidatePath("/propietarios");
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2003") {
        return { error: "No se puede eliminar el propietario porque tiene propiedades asociadas." };
      }

      if (error.code === "P2025") {
        return { error: "El propietario ya no existe." };
      }
    }

    return { error: "No se pudo eliminar el propietario." };
  }

  redirect("/propietarios");
}
