"use server";

import { TipoClienteLegal } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth";
import {
  canCreateCliente,
  canDeleteCliente,
  canEditCliente,
} from "@/lib/clientes/permissions";
import { clienteCreateSchema, clienteUpdateSchema } from "@/lib/clientes/schemas";
import { prisma } from "@/lib/prisma";

export type ActionResult =
  | {
      error?: string;
      fieldErrors?: Record<string, string>;
    }
  | undefined;

type ParsedPayload = {
  nombre: string;
  tipo: TipoClienteLegal;
  cedula?: string | null;
  rnc?: string | null;
  telefono?: string | null;
  email?: string | null;
  direccion?: string | null;
  notas?: string | null;
  propietarioId?: string | null;
  inquilinoId?: string | null;
};

function readPayload(formData: FormData) {
  return {
    nombre: formData.get("nombre"),
    tipo: formData.get("tipo"),
    cedula: formData.get("cedula"),
    rnc: formData.get("rnc"),
    telefono: formData.get("telefono"),
    email: formData.get("email"),
    direccion: formData.get("direccion"),
    notas: formData.get("notas"),
    propietarioId: formData.get("propietarioId"),
    inquilinoId: formData.get("inquilinoId"),
  };
}

function mapFieldErrors(error: z.ZodError) {
  const flattened: Record<string, string[] | undefined> = error.flatten().fieldErrors;
  const result: Record<string, string> = {};

  Object.keys(flattened).forEach((field) => {
    const message = flattened[field]?.[0];
    if (message) {
      result[field] = message;
    }
  });

  return result;
}

async function validateUniqueFields(
  data: ParsedPayload,
  currentClienteId?: string
): Promise<Record<string, string>> {
  const fieldErrors: Record<string, string> = {};

  if (data.cedula) {
    const existingCedula = await prisma.clienteLegal.findFirst({
      where: {
        cedula: data.cedula,
        ...(currentClienteId
          ? {
              id: { not: currentClienteId },
            }
          : {}),
      },
      select: { id: true },
    });

    if (existingCedula) {
      fieldErrors.cedula = "La cédula ya está registrada en otro cliente.";
    }
  }

  if (data.rnc) {
    const existingRnc = await prisma.clienteLegal.findFirst({
      where: {
        rnc: data.rnc,
        ...(currentClienteId
          ? {
              id: { not: currentClienteId },
            }
          : {}),
      },
      select: { id: true },
    });

    if (existingRnc) {
      fieldErrors.rnc = "El RNC ya está registrado en otro cliente.";
    }
  }

  if (data.propietarioId) {
    const existingPropietarioLink = await prisma.clienteLegal.findFirst({
      where: {
        propietarioId: data.propietarioId,
        ...(currentClienteId
          ? {
              id: { not: currentClienteId },
            }
          : {}),
      },
      select: { id: true },
    });

    if (existingPropietarioLink) {
      fieldErrors.propietarioId = "Este propietario ya está vinculado a otro cliente legal.";
    }
  }

  if (data.inquilinoId) {
    const existingInquilinoLink = await prisma.clienteLegal.findFirst({
      where: {
        inquilinoId: data.inquilinoId,
        ...(currentClienteId
          ? {
              id: { not: currentClienteId },
            }
          : {}),
      },
      select: { id: true },
    });

    if (existingInquilinoLink) {
      fieldErrors.inquilinoId = "Este inquilino ya está vinculado a otro cliente legal.";
    }
  }

  return fieldErrors;
}

export async function crearCliente(
  _prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user) {
    return { error: "Sesión inválida. Inicia sesión de nuevo." };
  }

  if (!canCreateCliente(session.user.rol)) {
    return { error: "No tienes permisos para crear clientes." };
  }

  const parsed = clienteCreateSchema.safeParse(readPayload(formData));
  if (!parsed.success) {
    return { fieldErrors: mapFieldErrors(parsed.error) };
  }

  const fieldErrors = await validateUniqueFields(parsed.data);
  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  let createdId: string | undefined;
  try {
    const created = await prisma.clienteLegal.create({
      data: parsed.data,
      select: { id: true },
    });
    createdId = created.id;
  } catch {
    return { error: "No se pudo crear el cliente. Intenta nuevamente." };
  }

  revalidatePath("/clientes");
  redirect(`/clientes/${createdId}`);
}

export async function actualizarCliente(
  clienteId: string,
  _prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user) {
    return { error: "Sesión inválida. Inicia sesión de nuevo." };
  }

  const existing = await prisma.clienteLegal.findUnique({
    where: { id: clienteId },
    select: { id: true },
  });

  if (!existing) {
    return { error: "El cliente no existe." };
  }

  const canEdit = await canEditCliente(session.user.id, clienteId, session.user.rol);
  if (!canEdit) {
    return { error: "No tienes permisos para editar este cliente." };
  }

  const parsed = clienteUpdateSchema.safeParse({
    id: clienteId,
    ...readPayload(formData),
  });
  if (!parsed.success) {
    return { fieldErrors: mapFieldErrors(parsed.error) };
  }

  const fieldErrors = await validateUniqueFields(parsed.data, clienteId);
  if (Object.keys(fieldErrors).length > 0) {
    return { fieldErrors };
  }

  try {
    await prisma.clienteLegal.update({
      where: { id: clienteId },
      data: parsed.data,
    });
  } catch {
    return { error: "No se pudo actualizar el cliente." };
  }

  revalidatePath("/clientes");
  revalidatePath(`/clientes/${clienteId}`);
  redirect(`/clientes/${clienteId}`);
}

export async function eliminarCliente(
  clienteId: string,
  _prevState: ActionResult,
  _formData: FormData
): Promise<ActionResult> {
  void _prevState;
  void _formData;

  const session = await auth();
  if (!session?.user) {
    return { error: "Sesión inválida. Inicia sesión de nuevo." };
  }

  if (!canDeleteCliente(session.user.rol)) {
    return { error: "No tienes permisos para eliminar clientes." };
  }

  const casosActivos = await prisma.caso.count({
    where: {
      clienteId,
      estado: {
        in: ["ABIERTO", "EN_PROCESO", "EN_ESPERA"],
      },
    },
  });

  if (casosActivos > 0) {
    return { error: "No puedes eliminar un cliente con casos activos." };
  }

  try {
    await prisma.clienteLegal.delete({
      where: { id: clienteId },
    });
  } catch {
    return { error: "No se pudo eliminar el cliente." };
  }

  revalidatePath("/clientes");
  redirect("/clientes");
}
