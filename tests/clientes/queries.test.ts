import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  clienteFindManyMock,
  clienteCountMock,
  clienteFindUniqueMock,
  propietarioFindManyMock,
  inquilinoFindManyMock,
} = vi.hoisted(() => ({
  clienteFindManyMock: vi.fn(),
  clienteCountMock: vi.fn(),
  clienteFindUniqueMock: vi.fn(),
  propietarioFindManyMock: vi.fn(),
  inquilinoFindManyMock: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    clienteLegal: {
      findMany: clienteFindManyMock,
      count: clienteCountMock,
      findUnique: clienteFindUniqueMock,
    },
    propietario: {
      findMany: propietarioFindManyMock,
    },
    inquilino: {
      findMany: inquilinoFindManyMock,
    },
  },
}));

import {
  getClienteById,
  getClienteFormCatalogs,
  getClientes,
} from "@/lib/clientes/queries";

describe("clientes queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getClientes aplica filtros por tipo y búsqueda", async () => {
    clienteFindManyMock.mockResolvedValueOnce([]);
    clienteCountMock.mockResolvedValueOnce(0);

    const result = await getClientes({ tipo: "PERSONA_FISICA", search: "ana" });

    expect(clienteFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          tipo: "PERSONA_FISICA",
          OR: [
            { nombre: { contains: "ana", mode: "insensitive" } },
            { cedula: { contains: "ana", mode: "insensitive" } },
            { rnc: { contains: "ana", mode: "insensitive" } },
          ],
        },
        skip: 0,
        take: 10,
      })
    );
    expect(clienteCountMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          tipo: "PERSONA_FISICA",
          OR: [
            { nombre: { contains: "ana", mode: "insensitive" } },
            { cedula: { contains: "ana", mode: "insensitive" } },
            { rnc: { contains: "ana", mode: "insensitive" } },
          ],
        },
      })
    );
    expect(result).toEqual({
      clientes: [],
      total: 0,
      page: 1,
      pageSize: 10,
    });
  });

  it("getClientes retorna página 2 con offset correcto", async () => {
    clienteFindManyMock.mockResolvedValueOnce([
      {
        id: "cli-11",
        nombre: "Cliente 11",
      },
    ]);
    clienteCountMock.mockResolvedValueOnce(25);

    const result = await getClientes({ page: 2, pageSize: 10 });

    expect(clienteFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 10,
        take: 10,
      })
    );
    expect(result).toEqual({
      clientes: [
        {
          id: "cli-11",
          nombre: "Cliente 11",
        },
      ],
      total: 25,
      page: 2,
      pageSize: 10,
    });
  });

  it("getClienteById incluye relaciones y conteos", async () => {
    clienteFindUniqueMock.mockResolvedValueOnce({ id: "cli-1" });

    const result = await getClienteById("cli-1");

    expect(result).toEqual({ id: "cli-1" });
    expect(clienteFindUniqueMock).toHaveBeenCalledWith({
      where: { id: "cli-1" },
      include: {
        propietario: true,
        inquilino: true,
        casos: {
          select: {
            id: true,
            numero: true,
            titulo: true,
            estado: true,
          },
          orderBy: {
            creadoEn: "desc",
          },
          take: 5,
        },
        _count: {
          select: {
            casos: true,
            honorarios: true,
          },
        },
      },
    });
  });

  it("getClienteFormCatalogs devuelve solo disponibles", async () => {
    propietarioFindManyMock.mockResolvedValueOnce([{ id: "p1", nombre: "Prop 1" }]);
    inquilinoFindManyMock.mockResolvedValueOnce([{ id: "i1", nombre: "Inq 1" }]);

    const result = await getClienteFormCatalogs();

    expect(result.propietarios).toEqual([{ id: "p1", nombre: "Prop 1" }]);
    expect(result.inquilinos).toEqual([{ id: "i1", nombre: "Inq 1" }]);
    expect(propietarioFindManyMock).toHaveBeenCalledWith({
      where: {
        clienteLegal: null,
      },
      select: {
        id: true,
        nombre: true,
      },
      orderBy: { nombre: "asc" },
    });
    expect(inquilinoFindManyMock).toHaveBeenCalledWith({
      where: {
        clienteLegal: null,
      },
      select: {
        id: true,
        nombre: true,
      },
      orderBy: { nombre: "asc" },
    });
  });
});
