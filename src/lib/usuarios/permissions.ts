import { Rol } from "@prisma/client";

export function canReadUsuarios(rol: Rol): boolean {
  return rol === "SUPER_ADMIN" || rol === "ADMIN";
}

export function canCreateUsuario(rol: Rol): boolean {
  return canReadUsuarios(rol);
}

export function canUpdateUsuario(actorRol: Rol, targetRol: Rol, nextRol: Rol): boolean {
  if (actorRol === "SUPER_ADMIN") {
    return true;
  }

  if (actorRol !== "ADMIN") {
    return false;
  }

  if (targetRol === "SUPER_ADMIN") {
    return false;
  }

  return nextRol !== "SUPER_ADMIN";
}

export function canToggleUsuarioActivo(actorRol: Rol, targetRol: Rol): boolean {
  if (actorRol === "SUPER_ADMIN") {
    return true;
  }

  if (actorRol !== "ADMIN") {
    return false;
  }

  return targetRol !== "SUPER_ADMIN";
}
