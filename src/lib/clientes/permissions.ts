import { Rol } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export function canCreateCliente(rol: Rol): boolean {
  return rol === "SUPER_ADMIN" || rol === "ADMIN" || rol === "ABOGADO";
}

export function canDeleteCliente(rol: Rol): boolean {
  return rol === "SUPER_ADMIN" || rol === "ADMIN";
}

export async function canEditCliente(
  userId: string,
  clienteId: string,
  rol: Rol
): Promise<boolean> {
  if (rol === "SUPER_ADMIN" || rol === "ADMIN") {
    return true;
  }

  if (rol !== "ABOGADO") {
    return false;
  }

  const caso = await prisma.caso.findFirst({
    where: {
      abogadoId: userId,
      clienteId,
    },
    select: { id: true },
  });

  return caso !== null;
}
