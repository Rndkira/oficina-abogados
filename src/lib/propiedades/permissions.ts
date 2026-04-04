import { Rol } from "@prisma/client";

type SessionUser = {
  id: string;
  rol: Rol;
};

export function isAdminRole(rol: Rol): boolean {
  return rol === "ADMIN" || rol === "SUPER_ADMIN";
}

export function buildPropiedadesWhereByRole(user: SessionUser): { abogadoId?: string } {
  if (isAdminRole(user.rol)) {
    return {};
  }

  return { abogadoId: user.id };
}

export function canAccessPropiedad(user: SessionUser, propiedadAbogadoId: string): boolean {
  return isAdminRole(user.rol) || user.id === propiedadAbogadoId;
}

export function resolveAbogadoIdForSave(
  user: SessionUser,
  requestedAbogadoId?: string
): string | null {
  if (!isAdminRole(user.rol)) {
    return user.id;
  }

  return requestedAbogadoId ?? null;
}
