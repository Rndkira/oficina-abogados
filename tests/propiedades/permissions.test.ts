import { describe, expect, it } from "vitest";

import {
  buildPropiedadesWhereByRole,
  canAccessPropiedad,
  resolveAbogadoIdForSave,
} from "@/lib/propiedades/permissions";

describe("propiedades permissions", () => {
  it("devuelve filtro vacío para ADMIN/SUPER_ADMIN", () => {
    expect(buildPropiedadesWhereByRole({ id: "a1", rol: "ADMIN" })).toEqual({});
    expect(buildPropiedadesWhereByRole({ id: "a2", rol: "SUPER_ADMIN" })).toEqual({});
  });

  it("acota por abogadoId para ABOGADO", () => {
    expect(buildPropiedadesWhereByRole({ id: "ab1", rol: "ABOGADO" })).toEqual({
      abogadoId: "ab1",
    });
  });

  it("fuerza abogadoId de la sesión para ABOGADO al guardar", () => {
    expect(
      resolveAbogadoIdForSave({ id: "ab2", rol: "ABOGADO" }, "otro-abogado")
    ).toBe("ab2");
  });

  it("permite abogadoId elegido para ADMIN/SUPER_ADMIN", () => {
    expect(resolveAbogadoIdForSave({ id: "admin-1", rol: "ADMIN" }, "ab3")).toBe("ab3");
    expect(
      resolveAbogadoIdForSave({ id: "sa-1", rol: "SUPER_ADMIN" }, "ab4")
    ).toBe("ab4");
  });

  it("autoriza acceso a propiedad propia para ABOGADO y bloquea ajena", () => {
    expect(canAccessPropiedad({ id: "ab1", rol: "ABOGADO" }, "ab1")).toBe(true);
    expect(canAccessPropiedad({ id: "ab1", rol: "ABOGADO" }, "ab2")).toBe(false);
  });
});
