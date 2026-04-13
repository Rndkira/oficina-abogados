"use server";

import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { forbidden, redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import {
  canCreateUsuario,
  canToggleUsuarioActivo,
  canUpdateUsuario,
} from "@/lib/usuarios/permissions";
import { getUsuarioById, isUsuarioEmailAvailable } from "@/lib/usuarios/queries";
import { usuarioCreateSchema, usuarioUpdateSchema } from "@/lib/usuarios/schemas";
import type { UsuarioActionState, UsuarioField } from "@/lib/usuarios/types";
import { prisma } from "@/lib/prisma";

const PASSWORD_SALT_ROUNDS = 12;

function mapFieldErrors(error: { flatten: () => { fieldErrors: Record<string, string[]> } }) {
  const flattened = error.flatten().fieldErrors;
  const result: Partial<Record<UsuarioField, string>> = {};

  (Object.keys(flattened) as UsuarioField[]).forEach((field) => {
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
    email: formData.get("email"),
    rol: formData.get("rol"),
    activo: formData.get("activo"),
    password: formData.get("password"),
  };
}

function mapPrismaCreateOrUpdateError(error: unknown): UsuarioActionState {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    const target = Array.isArray(error.meta?.target) ? error.meta.target : [];
    if (target.includes("email")) {
      return { fieldErrors: { email: "El email ya está registrado." } };
    }
  }

  return { error: "No se pudo guardar el usuario. Intenta nuevamente." };
}

export async function createUsuario(_prevState: UsuarioActionState, formData: FormData): Promise<UsuarioActionState> {
  const session = await auth();
  if (!session?.user) {
    forbidden();
  }

  if (!canCreateUsuario(session.user.rol)) {
    forbidden();
  }

  const parsed = usuarioCreateSchema.safeParse(readPayload(formData));
  if (!parsed.success) {
    return { fieldErrors: mapFieldErrors(parsed.error) };
  }

  if (!canUpdateUsuario(session.user.rol, session.user.rol, parsed.data.rol)) {
    forbidden();
  }

  if (!(await isUsuarioEmailAvailable(parsed.data.email))) {
    return { fieldErrors: { email: "El email ya está registrado." } };
  }

  const hashedPassword = await bcrypt.hash(parsed.data.password, PASSWORD_SALT_ROUNDS);

  try {
    await prisma.usuario.create({
      data: {
        nombre: parsed.data.nombre,
        email: parsed.data.email,
        rol: parsed.data.rol,
        activo: parsed.data.activo,
        password: hashedPassword,
      },
      select: { id: true },
    });

    revalidatePath("/usuarios");
    redirect("/usuarios");
  } catch (error) {
    return mapPrismaCreateOrUpdateError(error);
  }
}

export async function updateUsuario(
  usuarioId: string,
  _prevState: UsuarioActionState,
  formData: FormData
): Promise<UsuarioActionState> {
  const session = await auth();
  if (!session?.user) {
    forbidden();
  }

  const existing = await getUsuarioById(usuarioId);
  if (!existing) {
    return { error: "El usuario no existe." };
  }

  const parsed = usuarioUpdateSchema.safeParse({
    id: usuarioId,
    ...readPayload(formData),
  });

  if (!parsed.success) {
    return { fieldErrors: mapFieldErrors(parsed.error) };
  }

  if (!canUpdateUsuario(session.user.rol, existing.rol, parsed.data.rol)) {
    forbidden();
  }

  if (!(await isUsuarioEmailAvailable(parsed.data.email, usuarioId))) {
    return { fieldErrors: { email: "El email ya está registrado." } };
  }

  try {
    const data: Prisma.UsuarioUpdateInput = {
      nombre: parsed.data.nombre,
      email: parsed.data.email,
      rol: parsed.data.rol,
      activo: parsed.data.activo,
    };

    if (parsed.data.password) {
      data.password = await bcrypt.hash(parsed.data.password, PASSWORD_SALT_ROUNDS);
    }

    await prisma.usuario.update({
      where: { id: usuarioId },
      data,
    });

    revalidatePath("/usuarios");
    revalidatePath(`/usuarios/${usuarioId}/editar`);
    redirect("/usuarios");
  } catch (error) {
    return mapPrismaCreateOrUpdateError(error);
  }
}

export async function setUsuarioActivo(usuarioId: string, activo: boolean): Promise<void> {
  const session = await auth();
  if (!session?.user) {
    forbidden();
  }

  const existing = await getUsuarioById(usuarioId);
  if (!existing) {
    return;
  }

  if (!canToggleUsuarioActivo(session.user.rol, existing.rol)) {
    forbidden();
  }

  await prisma.usuario.update({
    where: { id: usuarioId },
    data: { activo },
  });

  revalidatePath("/usuarios");
}
