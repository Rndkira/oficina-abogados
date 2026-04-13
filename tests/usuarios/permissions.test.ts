import { describe, expect, it } from "vitest";

import {
  canCreateUsuario,
  canReadUsuarios,
  canToggleUsuarioActivo,
  canUpdateUsuario,
} from "@/lib/usuarios/permissions";

describe("usuarios permissions", () => {
  it("solo permite lectura y creación a ADMIN y SUPER_ADMIN", () => {
    expect(canReadUsuarios("SUPER_ADMIN")).toBe(true);
    expect(canReadUsuarios("ADMIN")).toBe(true);
    expect(canReadUsuarios("ABOGADO")).toBe(false);
    expect(canReadUsuarios("ASISTENTE")).toBe(false);

    expect(canCreateUsuario("SUPER_ADMIN")).toBe(true);
    expect(canCreateUsuario("ADMIN")).toBe(true);
    expect(canCreateUsuario("ABOGADO")).toBe(false);
    expect(canCreateUsuario("ASISTENTE")).toBe(false);
  });

  it("SUPER_ADMIN puede editar cualquier rol", () => {
    expect(canUpdateUsuario("SUPER_ADMIN", "SUPER_ADMIN", "SUPER_ADMIN")).toBe(true);
    expect(canUpdateUsuario("SUPER_ADMIN", "ADMIN", "ASISTENTE")).toBe(true);
  });

  it("ADMIN no puede editar usuarios SUPER_ADMIN ni promover a SUPER_ADMIN", () => {
    expect(canUpdateUsuario("ADMIN", "SUPER_ADMIN", "SUPER_ADMIN")).toBe(false);
    expect(canUpdateUsuario("ADMIN", "ABOGADO", "SUPER_ADMIN")).toBe(false);
    expect(canUpdateUsuario("ADMIN", "ABOGADO", "ABOGADO")).toBe(true);
  });

  it("ADMIN no puede activar/desactivar SUPER_ADMIN", () => {
    expect(canToggleUsuarioActivo("ADMIN", "SUPER_ADMIN")).toBe(false);
    expect(canToggleUsuarioActivo("ADMIN", "ABOGADO")).toBe(true);
    expect(canToggleUsuarioActivo("SUPER_ADMIN", "SUPER_ADMIN")).toBe(true);
  });
});
