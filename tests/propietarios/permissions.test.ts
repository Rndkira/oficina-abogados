import { describe, expect, it } from "vitest";

import {
  canCreatePropietario,
  canDeletePropietario,
  canReadPropietarios,
  canUpdatePropietario,
} from "@/lib/propietarios/permissions";

describe("propietarios permissions", () => {
  it("permite lectura, creación y edición a todos los roles funcionales", () => {
    expect(canReadPropietarios("SUPER_ADMIN")).toBe(true);
    expect(canReadPropietarios("ADMIN")).toBe(true);
    expect(canReadPropietarios("ABOGADO")).toBe(true);
    expect(canReadPropietarios("ASISTENTE")).toBe(true);

    expect(canCreatePropietario("SUPER_ADMIN")).toBe(true);
    expect(canCreatePropietario("ADMIN")).toBe(true);
    expect(canCreatePropietario("ABOGADO")).toBe(true);
    expect(canCreatePropietario("ASISTENTE")).toBe(true);

    expect(canUpdatePropietario("SUPER_ADMIN")).toBe(true);
    expect(canUpdatePropietario("ADMIN")).toBe(true);
    expect(canUpdatePropietario("ABOGADO")).toBe(true);
    expect(canUpdatePropietario("ASISTENTE")).toBe(true);
  });

  it("solo permite eliminar a ADMIN y SUPER_ADMIN", () => {
    expect(canDeletePropietario("SUPER_ADMIN")).toBe(true);
    expect(canDeletePropietario("ADMIN")).toBe(true);
    expect(canDeletePropietario("ABOGADO")).toBe(false);
    expect(canDeletePropietario("ASISTENTE")).toBe(false);
  });
});
