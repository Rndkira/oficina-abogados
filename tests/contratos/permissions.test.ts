import { describe, expect, it } from "vitest";

import {
  buildContratosWhereByRole,
  canCreateContrato,
  canReadContratos,
  canUpdateContrato,
  resolveAbogadoIdForSave,
} from "@/lib/contratos/permissions";

describe("contratos permissions", () => {
  it("permite lectura/creación/edición a roles operativos", () => {
    expect(canReadContratos("SUPER_ADMIN")).toBe(true);
    expect(canReadContratos("ADMIN")).toBe(true);
    expect(canReadContratos("ABOGADO")).toBe(true);
    expect(canReadContratos("ASISTENTE")).toBe(true);

    expect(canCreateContrato("SUPER_ADMIN")).toBe(true);
    expect(canCreateContrato("ADMIN")).toBe(true);
    expect(canCreateContrato("ABOGADO")).toBe(true);
    expect(canCreateContrato("ASISTENTE")).toBe(true);

    expect(canUpdateContrato("SUPER_ADMIN")).toBe(true);
    expect(canUpdateContrato("ADMIN")).toBe(true);
    expect(canUpdateContrato("ABOGADO")).toBe(true);
    expect(canUpdateContrato("ASISTENTE")).toBe(true);
  });

  it("scope por rol: ADMIN/SUPER_ADMIN ven todo; otros por abogadoId", () => {
    expect(buildContratosWhereByRole({ id: "a-1", rol: "ADMIN" })).toEqual({});
    expect(buildContratosWhereByRole({ id: "sa-1", rol: "SUPER_ADMIN" })).toEqual({});
    expect(buildContratosWhereByRole({ id: "ab-9", rol: "ABOGADO" })).toEqual({ abogadoId: "ab-9" });
    expect(buildContratosWhereByRole({ id: "as-3", rol: "ASISTENTE" })).toEqual({ abogadoId: "as-3" });
  });

  it("fuerza abogadoId de sesión para roles no admin", () => {
    expect(resolveAbogadoIdForSave({ id: "ab-1", rol: "ABOGADO" }, "otro")).toBe("ab-1");
    expect(resolveAbogadoIdForSave({ id: "as-1", rol: "ASISTENTE" }, "otro")).toBe("as-1");
  });

  it("permite abogadoId solicitado para admin", () => {
    expect(resolveAbogadoIdForSave({ id: "ad-1", rol: "ADMIN" }, "ab-2")).toBe("ab-2");
    expect(resolveAbogadoIdForSave({ id: "sa-1", rol: "SUPER_ADMIN" }, "ab-3")).toBe("ab-3");
  });
});
