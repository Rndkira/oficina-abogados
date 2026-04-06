import { Rol } from "@prisma/client";

function isAllowedCrudRole(rol: Rol): boolean {
  return rol === "SUPER_ADMIN" || rol === "ADMIN" || rol === "ABOGADO" || rol === "ASISTENTE";
}

export function canReadPropietarios(rol: Rol): boolean {
  return isAllowedCrudRole(rol);
}

export function canCreatePropietario(rol: Rol): boolean {
  return isAllowedCrudRole(rol);
}

export function canUpdatePropietario(rol: Rol): boolean {
  return isAllowedCrudRole(rol);
}

export function canDeletePropietario(rol: Rol): boolean {
  return rol === "SUPER_ADMIN" || rol === "ADMIN";
}
