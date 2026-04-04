import { beforeEach, describe, expect, it, vi } from "vitest";

const { findManyMock, findFirstMock, propietariosFindManyMock, abogadosFindManyMock } = vi.hoisted(() => ({
  findManyMock: vi.fn(),
  findFirstMock: vi.fn(),
  propietariosFindManyMock: vi.fn(),
  abogadosFindManyMock: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    propiedad: {
      findMany: findManyMock,
      findFirst: findFirstMock,
    },
    propietario: {
      findMany: propietariosFindManyMock,
    },
    usuario: {
      findMany: abogadosFindManyMock,
    },
  },
}));

import {
  getPropiedadDetalleForUser,
  getPropiedadFormCatalogs,
  listPropiedadesForUser,
} from "@/lib/propiedades/queries";

describe("propiedades queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("aplica filtros de estado, tipo y búsqueda en listado", async () => {
    findManyMock.mockResolvedValueOnce([]);

    await listPropiedadesForUser(
      { id: "ab-1", rol: "ABOGADO" },
      { estado: "DISPONIBLE", tipo: "CASA", q: "gazcue" }
    );

    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          abogadoId: "ab-1",
          estado: "DISPONIBLE",
          tipo: "CASA",
          OR: [
            { nombre: { contains: "gazcue", mode: "insensitive" } },
            { direccion: { contains: "gazcue", mode: "insensitive" } },
          ],
        },
      })
    );
  });

  it("ADMIN ve todas las propiedades sin filtro por abogado", async () => {
    findManyMock.mockResolvedValueOnce([]);

    await listPropiedadesForUser(
      { id: "admin-1", rol: "ADMIN" },
      { estado: undefined, tipo: undefined, q: undefined }
    );

    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {},
      })
    );
  });

  it("ABOGADO ve solo propiedades asignadas a su usuario", async () => {
    findManyMock.mockResolvedValueOnce([]);

    await listPropiedadesForUser(
      { id: "ab-9", rol: "ABOGADO" },
      { estado: undefined, tipo: undefined, q: undefined }
    );

    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { abogadoId: "ab-9" },
      })
    );
  });

  it("devuelve detalle accesible para ADMIN", async () => {
    findFirstMock.mockResolvedValueOnce({ id: "p1" });

    const result = await getPropiedadDetalleForUser("p1", { id: "admin-1", rol: "ADMIN" });

    expect(result).toEqual({ id: "p1" });
    expect(findFirstMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "p1" },
      })
    );
  });

  it("bloquea detalle de propiedad ajena para ABOGADO", async () => {
    findFirstMock.mockResolvedValueOnce(null);

    const result = await getPropiedadDetalleForUser("p2", { id: "ab-1", rol: "ABOGADO" });

    expect(result).toBeNull();
    expect(findFirstMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "p2", abogadoId: "ab-1" },
      })
    );
  });

  it("carga propietarios y abogados para ADMIN", async () => {
    propietariosFindManyMock.mockResolvedValueOnce([{ id: "pr1", nombre: "Dueño" }]);
    abogadosFindManyMock.mockResolvedValueOnce([{ id: "ab1", nombre: "Lic. Pérez" }]);

    const catalogs = await getPropiedadFormCatalogs({ id: "admin-1", rol: "ADMIN", nombre: "Admin" });

    expect(catalogs.propietarios).toHaveLength(1);
    expect(catalogs.abogados).toHaveLength(1);
    expect(catalogs.puedeElegirAbogado).toBe(true);
  });
});
