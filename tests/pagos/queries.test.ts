import { beforeEach, describe, expect, it, vi } from "vitest";

const { pagoFindManyMock, pagoCountMock, pagoFindFirstMock, contratoFindManyMock, contratoFindFirstMock } = vi.hoisted(() => ({
  pagoFindManyMock: vi.fn(),
  pagoCountMock: vi.fn(),
  pagoFindFirstMock: vi.fn(),
  contratoFindManyMock: vi.fn(),
  contratoFindFirstMock: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    pago: {
      findMany: pagoFindManyMock,
      count: pagoCountMock,
      findFirst: pagoFindFirstMock,
    },
    contrato: {
      findMany: contratoFindManyMock,
      findFirst: contratoFindFirstMock,
    },
  },
}));

import { existsPagoDuplicate, getEligibleContratoByIdForUser, getPagoFormCatalogs, getPagosForUser } from "@/lib/pagos/queries";

describe("pagos queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("listado aplica búsqueda por contrato/inquilino/propiedad, estado y scope por contrato.abogadoId", async () => {
    pagoFindManyMock.mockResolvedValueOnce([]);
    pagoCountMock.mockResolvedValueOnce(0);

    const result = await getPagosForUser(
      { id: "ab-1", rol: "ABOGADO" },
      { search: " ana ", estado: "PENDIENTE", page: 1, pageSize: 20 }
    );

    expect(pagoFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          contrato: { abogadoId: "ab-1" },
          estado: "PENDIENTE",
          OR: [
            { contrato: { numero: { contains: "ana", mode: "insensitive" } } },
            {
              contrato: {
                inquilino: {
                  nombre: { contains: "ana", mode: "insensitive" },
                },
              },
            },
            {
              contrato: {
                propiedad: {
                  nombre: { contains: "ana", mode: "insensitive" },
                },
              },
            },
          ],
        },
        skip: 0,
        take: 20,
      })
    );
    expect(result).toEqual({ pagos: [], total: 0, page: 1, pageSize: 20 });
  });

  it("catálogo de nuevo pago trae solo contratos ACTIVO/EN_RENOVACION con scope del usuario", async () => {
    contratoFindManyMock.mockResolvedValueOnce([{ id: "ct-1", numero: "CT-1" }]);

    const result = await getPagoFormCatalogs({ id: "ab-1", rol: "ABOGADO" });

    expect(result.contratos).toEqual([{ id: "ct-1", numero: "CT-1" }]);
    expect(contratoFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          estado: { in: ["ACTIVO", "EN_RENOVACION"] },
          abogadoId: "ab-1",
        },
      })
    );
  });

  it("contrato elegible valida estado y permisos por rol", async () => {
    contratoFindFirstMock.mockResolvedValueOnce({ id: "ct-1", numero: "CT-1" });

    const result = await getEligibleContratoByIdForUser("ct-1", { id: "as-1", rol: "ASISTENTE" });

    expect(result).toEqual({ id: "ct-1", numero: "CT-1" });
    expect(contratoFindFirstMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: "ct-1",
          estado: { in: ["ACTIVO", "EN_RENOVACION"] },
          abogadoId: "as-1",
        },
      })
    );
  });

  it("detecta duplicado por contratoId+mes+anio", async () => {
    pagoFindFirstMock.mockResolvedValueOnce({ id: "pg-1" });

    await expect(existsPagoDuplicate("ct-1", 4, 2026)).resolves.toBe(true);
    expect(pagoFindFirstMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { contratoId: "ct-1", mes: 4, anio: 2026 },
      })
    );
  });
});
