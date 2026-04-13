import { describe, expect, it } from "vitest";

import { buildPagosWhereByRole, canCreatePago, canReadPagos } from "@/lib/pagos/permissions";

describe("pagos permissions", () => {
  it("permite lectura y creación a roles operativos", () => {
    expect(canReadPagos("SUPER_ADMIN")).toBe(true);
    expect(canReadPagos("ADMIN")).toBe(true);
    expect(canReadPagos("ABOGADO")).toBe(true);
    expect(canReadPagos("ASISTENTE")).toBe(true);

    expect(canCreatePago("SUPER_ADMIN")).toBe(true);
    expect(canCreatePago("ADMIN")).toBe(true);
    expect(canCreatePago("ABOGADO")).toBe(true);
    expect(canCreatePago("ASISTENTE")).toBe(true);
  });

  it("scope por rol: ADMIN/SUPER_ADMIN ven todo; otros por contrato.abogadoId", () => {
    expect(buildPagosWhereByRole({ id: "ad-1", rol: "ADMIN" })).toEqual({});
    expect(buildPagosWhereByRole({ id: "sa-1", rol: "SUPER_ADMIN" })).toEqual({});
    expect(buildPagosWhereByRole({ id: "ab-1", rol: "ABOGADO" })).toEqual({
      contrato: { abogadoId: "ab-1" },
    });
    expect(buildPagosWhereByRole({ id: "as-1", rol: "ASISTENTE" })).toEqual({
      contrato: { abogadoId: "as-1" },
    });
  });
});
