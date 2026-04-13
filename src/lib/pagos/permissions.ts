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

export function canReadPagos(rol: Rol): boolean {
  return isAllowedCrudRole(rol);
}

export function canCreatePago(rol: Rol): boolean {
  return isAllowedCrudRole(rol);
}

export function buildPagosWhereByRole(user: SessionUser): { contrato?: { abogadoId: string } } {
  if (isAdminRole(user.rol)) {
    return {};
  }

  return {
    contrato: {
      abogadoId: user.id,
    },
  };
}
