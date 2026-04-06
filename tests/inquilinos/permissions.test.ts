import { describe, expect, it } from "vitest";

import {
  canCreateInquilino,
  canDeleteInquilino,
  canReadInquilinos,
  canUpdateInquilino,
} from "@/lib/inquilinos/permissions";

describe("inquilinos permissions", () => {
  it("permite lectura, creación y edición a SUPER_ADMIN, ADMIN, ABOGADO y ASISTENTE", () => {
    expect(canReadInquilinos("SUPER_ADMIN")).toBe(true);
    expect(canReadInquilinos("ADMIN")).toBe(true);
    expect(canReadInquilinos("ABOGADO")).toBe(true);
    expect(canReadInquilinos("ASISTENTE")).toBe(true);

    expect(canCreateInquilino("SUPER_ADMIN")).toBe(true);
    expect(canCreateInquilino("ADMIN")).toBe(true);
    expect(canCreateInquilino("ABOGADO")).toBe(true);
    expect(canCreateInquilino("ASISTENTE")).toBe(true);

    expect(canUpdateInquilino("SUPER_ADMIN")).toBe(true);
    expect(canUpdateInquilino("ADMIN")).toBe(true);
    expect(canUpdateInquilino("ABOGADO")).toBe(true);
    expect(canUpdateInquilino("ASISTENTE")).toBe(true);
  });

  it("solo permite eliminar inquilinos a ADMIN y SUPER_ADMIN", () => {
    expect(canDeleteInquilino("SUPER_ADMIN")).toBe(true);
    expect(canDeleteInquilino("ADMIN")).toBe(true);
    expect(canDeleteInquilino("ABOGADO")).toBe(false);
    expect(canDeleteInquilino("ASISTENTE")).toBe(false);
  });
});
