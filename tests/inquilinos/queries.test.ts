import { beforeEach, describe, expect, it, vi } from "vitest";

const { inquilinoFindManyMock, inquilinoCountMock, inquilinoFindUniqueMock, contratoCountMock } = vi.hoisted(
  () => ({
    inquilinoFindManyMock: vi.fn(),
    inquilinoCountMock: vi.fn(),
    inquilinoFindUniqueMock: vi.fn(),
    contratoCountMock: vi.fn(),
  })
);

vi.mock("@/lib/prisma", () => ({
  prisma: {
    inquilino: {
      findMany: inquilinoFindManyMock,
      count: inquilinoCountMock,
      findUnique: inquilinoFindUniqueMock,
    },
    contrato: {
      count: contratoCountMock,
    },
  },
}));

import {
  getInquilinoById,
  getInquilinos,
  hasInquilinoActiveContracts,
  isInquilinoCedulaAvailable,
} from "@/lib/inquilinos/queries";

describe("inquilinos queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getInquilinos aplica búsqueda y paginación", async () => {
    inquilinoFindManyMock.mockResolvedValueOnce([]);
    inquilinoCountMock.mockResolvedValueOnce(0);

    const result = await getInquilinos({ search: "   maria ", page: 1, pageSize: 20 });

    expect(inquilinoFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [
            { nombre: { contains: "maria", mode: "insensitive" } },
            { cedula: { contains: "maria", mode: "insensitive" } },
            { email: { contains: "maria", mode: "insensitive" } },
          ],
        },
        skip: 0,
        take: 20,
      })
    );
    expect(result).toEqual({
      inquilinos: [],
      total: 0,
      page: 1,
      pageSize: 20,
    });
  });

  it("getInquilinoById incluye contratos y conteo", async () => {
    inquilinoFindUniqueMock.mockResolvedValueOnce({ id: "inq-1" });

    const result = await getInquilinoById("inq-1");

    expect(result).toEqual({ id: "inq-1" });
    expect(inquilinoFindUniqueMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "inq-1" },
      })
    );
  });

  it("isInquilinoCedulaAvailable ignora vacío y rechaza duplicados", async () => {
    inquilinoFindUniqueMock.mockResolvedValueOnce({ id: "inq-2" });

    expect(await isInquilinoCedulaAvailable(" ")).toBe(true);
    expect(await isInquilinoCedulaAvailable("402-1234567-1")).toBe(false);
  });

  it("hasInquilinoActiveContracts usa estados activos de contrato", async () => {
    contratoCountMock.mockResolvedValueOnce(1);
    contratoCountMock.mockResolvedValueOnce(0);

    expect(await hasInquilinoActiveContracts("inq-8")).toBe(true);
    expect(await hasInquilinoActiveContracts("inq-9")).toBe(false);

    expect(contratoCountMock).toHaveBeenNthCalledWith(1, {
      where: {
        inquilinoId: "inq-8",
        estado: { in: ["ACTIVO", "EN_RENOVACION"] },
      },
    });
  });
});
