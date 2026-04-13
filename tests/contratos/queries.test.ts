import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  contratoFindManyMock,
  contratoCountMock,
  contratoFindFirstMock,
  contratoFindUniqueMock,
  propiedadesFindManyMock,
  inquilinosFindManyMock,
  usuariosFindManyMock,
  propiedadFindFirstMock,
} = vi.hoisted(() => ({
  contratoFindManyMock: vi.fn(),
  contratoCountMock: vi.fn(),
  contratoFindFirstMock: vi.fn(),
  contratoFindUniqueMock: vi.fn(),
  propiedadesFindManyMock: vi.fn(),
  inquilinosFindManyMock: vi.fn(),
  usuariosFindManyMock: vi.fn(),
  propiedadFindFirstMock: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    contrato: {
      findMany: contratoFindManyMock,
      count: contratoCountMock,
      findFirst: contratoFindFirstMock,
      findUnique: contratoFindUniqueMock,
    },
    propiedad: {
      findMany: propiedadesFindManyMock,
      findFirst: propiedadFindFirstMock,
    },
    inquilino: {
      findMany: inquilinosFindManyMock,
    },
    usuario: {
      findMany: usuariosFindManyMock,
    },
  },
}));

import {
  getAssignablePropiedadByIdForUser,
  getContratoByIdForUser,
  getContratoFormCatalogs,
  getContratosForUser,
  hasPropiedadActiveContract,
  isContratoNumeroAvailable,
} from "@/lib/contratos/queries";

describe("contratos queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("listado aplica búsqueda por número, filtro estado y scope por abogado", async () => {
    contratoFindManyMock.mockResolvedValueOnce([]);
    contratoCountMock.mockResolvedValueOnce(0);

    const result = await getContratosForUser(
      { id: "ab-1", rol: "ABOGADO" },
      { search: " CT-001 ", estado: "ACTIVO", page: 1, pageSize: 20 }
    );

    expect(contratoFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          abogadoId: "ab-1",
          estado: "ACTIVO",
          numero: {
            contains: "CT-001",
            mode: "insensitive",
          },
        },
        skip: 0,
        take: 20,
      })
    );
    expect(result).toEqual({ contratos: [], total: 0, page: 1, pageSize: 20 });
  });

  it("detalle usa findFirst con scope por rol", async () => {
    contratoFindFirstMock.mockResolvedValueOnce({ id: "ct-1" });

    const result = await getContratoByIdForUser("ct-1", { id: "ab-8", rol: "ABOGADO" });

    expect(result).toEqual({ id: "ct-1" });
    expect(contratoFindFirstMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "ct-1", abogadoId: "ab-8" },
      })
    );
  });

  it("catálogos para admin incluyen abogados activos", async () => {
    propiedadesFindManyMock.mockResolvedValueOnce([{ id: "p-1", nombre: "Casa" }]);
    inquilinosFindManyMock.mockResolvedValueOnce([{ id: "i-1", nombre: "Ana" }]);
    usuariosFindManyMock.mockResolvedValueOnce([{ id: "ab-1", nombre: "Lic" }]);

    const catalogs = await getContratoFormCatalogs({ id: "ad-1", rol: "ADMIN", nombre: "Admin" });

    expect(catalogs.puedeElegirAbogado).toBe(true);
    expect(catalogs.abogados).toHaveLength(1);
  });

  it("valida unicidad de número y contrato activo por propiedad", async () => {
    contratoFindUniqueMock.mockResolvedValueOnce({ id: "ct-x" });
    contratoCountMock.mockResolvedValueOnce(1);

    expect(await isContratoNumeroAvailable("CT-001")).toBe(false);
    expect(await hasPropiedadActiveContract("p-1")).toBe(true);
  });

  it("obtiene propiedad asignable por usuario no admin", async () => {
    propiedadFindFirstMock.mockResolvedValueOnce({ id: "p-1", abogadoId: "ab-1" });

    const result = await getAssignablePropiedadByIdForUser("p-1", { id: "ab-1", rol: "ABOGADO" });

    expect(result).toEqual({ id: "p-1", abogadoId: "ab-1" });
    expect(propiedadFindFirstMock).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "p-1", abogadoId: "ab-1" } })
    );
  });
});
