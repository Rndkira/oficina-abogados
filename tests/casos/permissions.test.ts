import { describe, expect, it } from "vitest";

import {
  buildCasosWhereByRole,
  canCreateCaso,
  canReadCasos,
  canUpdateCaso,
  resolveAbogadoIdForSave,
} from "@/lib/casos/permissions";

describe("casos permissions", () => {
  it("permite lectura/creación/edición a roles operativos", () => {
    expect(canReadCasos("SUPER_ADMIN")).toBe(true);
    expect(canReadCasos("ADMIN")).toBe(true);
    expect(canReadCasos("ABOGADO")).toBe(true);
    expect(canReadCasos("ASISTENTE")).toBe(true);

    expect(canCreateCaso("SUPER_ADMIN")).toBe(true);
    expect(canCreateCaso("ADMIN")).toBe(true);
    expect(canCreateCaso("ABOGADO")).toBe(true);
    expect(canCreateCaso("ASISTENTE")).toBe(true);

    expect(canUpdateCaso("SUPER_ADMIN")).toBe(true);
    expect(canUpdateCaso("ADMIN")).toBe(true);
    expect(canUpdateCaso("ABOGADO")).toBe(true);
    expect(canUpdateCaso("ASISTENTE")).toBe(true);
  });

  it("scope por rol: ADMIN/SUPER_ADMIN ven todo; otros por abogadoId", () => {
    expect(buildCasosWhereByRole({ id: "ad-1", rol: "ADMIN" })).toEqual({});
    expect(buildCasosWhereByRole({ id: "sa-1", rol: "SUPER_ADMIN" })).toEqual({});
    expect(buildCasosWhereByRole({ id: "ab-1", rol: "ABOGADO" })).toEqual({ abogadoId: "ab-1" });
    expect(buildCasosWhereByRole({ id: "as-1", rol: "ASISTENTE" })).toEqual({ abogadoId: "as-1" });
  });

  it("fuerza abogadoId de sesión para no admin", () => {
    expect(resolveAbogadoIdForSave({ id: "ab-9", rol: "ABOGADO" }, "otro")).toBe("ab-9");
    expect(resolveAbogadoIdForSave({ id: "as-9", rol: "ASISTENTE" }, "otro")).toBe("as-9");
  });

  it("respeta abogadoId enviado por admin", () => {
    expect(resolveAbogadoIdForSave({ id: "ad-1", rol: "ADMIN" }, "ab-2")).toBe("ab-2");
    expect(resolveAbogadoIdForSave({ id: "sa-1", rol: "SUPER_ADMIN" }, "ab-3")).toBe("ab-3");
  });
});
