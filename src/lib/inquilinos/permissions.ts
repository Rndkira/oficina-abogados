import { Rol } from "@prisma/client";

function isAllowedCrudRole(rol: Rol): boolean {
  return rol === "SUPER_ADMIN" || rol === "ADMIN" || rol === "ABOGADO" || rol === "ASISTENTE";
}

export function canReadInquilinos(rol: Rol): boolean {
  return isAllowedCrudRole(rol);
}

export function canCreateInquilino(rol: Rol): boolean {
  return isAllowedCrudRole(rol);
}

export function canUpdateInquilino(rol: Rol): boolean {
  return isAllowedCrudRole(rol);
}

export function canDeleteInquilino(rol: Rol): boolean {
  return rol === "SUPER_ADMIN" || rol === "ADMIN";
}
