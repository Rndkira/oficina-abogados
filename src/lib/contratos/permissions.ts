import { Rol } from "@prisma/client";

type SessionUser = {
  id: string;
  rol: Rol;
};

function isAllowedCrudRole(rol: Rol): boolean {
  return rol === "SUPER_ADMIN" || rol === "ADMIN" || rol === "ABOGADO" || rol === "ASISTENTE";
}

export function isAdminRole(rol: Rol): boolean {
  return rol === "ADMIN" || rol === "SUPER_ADMIN";
}

export function canReadContratos(rol: Rol): boolean {
  return isAllowedCrudRole(rol);
}

export function canCreateContrato(rol: Rol): boolean {
  return isAllowedCrudRole(rol);
}

export function canUpdateContrato(rol: Rol): boolean {
  return isAllowedCrudRole(rol);
}

export function buildContratosWhereByRole(user: SessionUser): { abogadoId?: string } {
  if (isAdminRole(user.rol)) {
    return {};
  }

  return { abogadoId: user.id };
}

export function resolveAbogadoIdForSave(user: SessionUser, requestedAbogadoId?: string): string | null {
  if (!isAdminRole(user.rol)) {
    return user.id;
  }

  return requestedAbogadoId ?? null;
}
