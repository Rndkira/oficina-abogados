import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  casoFindManyMock,
  casoCountMock,
  casoFindFirstMock,
  casoFindUniqueMock,
  clienteFindManyMock,
  clienteFindUniqueMock,
  usuarioFindManyMock,
  usuarioFindUniqueMock,
} = vi.hoisted(() => ({
  casoFindManyMock: vi.fn(),
  casoCountMock: vi.fn(),
  casoFindFirstMock: vi.fn(),
  casoFindUniqueMock: vi.fn(),
  clienteFindManyMock: vi.fn(),
  clienteFindUniqueMock: vi.fn(),
  usuarioFindManyMock: vi.fn(),
  usuarioFindUniqueMock: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    caso: {
      findMany: casoFindManyMock,
      count: casoCountMock,
      findFirst: casoFindFirstMock,
      findUnique: casoFindUniqueMock,
    },
    clienteLegal: {
      findMany: clienteFindManyMock,
      findUnique: clienteFindUniqueMock,
    },
    usuario: {
      findMany: usuarioFindManyMock,
      findUnique: usuarioFindUniqueMock,
    },
  },
}));

import {
  existsAbogadoActivoById,
  existsClienteById,
  getCasoByIdForUser,
  getCasoFormCatalogs,
  getCasosForUser,
  isCasoNumeroAvailable,
} from "@/lib/casos/queries";

describe("casos queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("listado aplica búsqueda por número/título/cliente/expediente y filtros por estado/tipo", async () => {
    casoFindManyMock.mockResolvedValueOnce([]);
    casoCountMock.mockResolvedValueOnce(0);

    const result = await getCasosForUser(
      { id: "ab-1", rol: "ABOGADO" },
      { search: " C-001 ", estado: "ABIERTO", tipo: "CIVIL", page: 1, pageSize: 20 }
    );

    expect(casoFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          abogadoId: "ab-1",
          estado: "ABIERTO",
          tipo: "CIVIL",
          OR: [
            { numero: { contains: "C-001", mode: "insensitive" } },
            { titulo: { contains: "C-001", mode: "insensitive" } },
            { expediente: { contains: "C-001", mode: "insensitive" } },
            { cliente: { nombre: { contains: "C-001", mode: "insensitive" } } },
          ],
        },
        skip: 0,
        take: 20,
      })
    );
    expect(result).toEqual({ casos: [], total: 0, page: 1, pageSize: 20 });
  });

  it("detalle usa findFirst con scope por rol", async () => {
    casoFindFirstMock.mockResolvedValueOnce({ id: "ca-1" });

    const result = await getCasoByIdForUser("ca-1", { id: "ab-8", rol: "ABOGADO" });

    expect(result).toEqual({ id: "ca-1" });
    expect(casoFindFirstMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "ca-1", abogadoId: "ab-8" },
      })
    );
  });

  it("catálogos para admin incluyen abogados activos", async () => {
    clienteFindManyMock.mockResolvedValueOnce([{ id: "cl-1", nombre: "Cliente" }]);
    usuarioFindManyMock.mockResolvedValueOnce([{ id: "ab-1", nombre: "Lic" }]);

    const catalogs = await getCasoFormCatalogs({ id: "ad-1", rol: "ADMIN", nombre: "Admin" });

    expect(catalogs.puedeElegirAbogado).toBe(true);
    expect(catalogs.abogados).toHaveLength(1);
  });

  it("valida unicidad de número", async () => {
    casoFindUniqueMock.mockResolvedValueOnce({ id: "ca-x" });

    expect(await isCasoNumeroAvailable("C-001")).toBe(false);
  });

  it("valida existencia de cliente y abogado activo", async () => {
    clienteFindUniqueMock.mockResolvedValueOnce({ id: "cl-1" });
    usuarioFindUniqueMock.mockResolvedValueOnce({ id: "ab-1", activo: true });

    expect(await existsClienteById("cl-1")).toBe(true);
    expect(await existsAbogadoActivoById("ab-1")).toBe(true);
  });
});
