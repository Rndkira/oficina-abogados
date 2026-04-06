import { beforeEach, describe, expect, it, vi } from "vitest";

const { propietarioFindManyMock, propietarioCountMock, propietarioFindUniqueMock, propiedadCountMock } = vi.hoisted(
  () => ({
    propietarioFindManyMock: vi.fn(),
    propietarioCountMock: vi.fn(),
    propietarioFindUniqueMock: vi.fn(),
    propiedadCountMock: vi.fn(),
  })
);

vi.mock("@/lib/prisma", () => ({
  prisma: {
    propietario: {
      findMany: propietarioFindManyMock,
      count: propietarioCountMock,
      findUnique: propietarioFindUniqueMock,
    },
    propiedad: {
      count: propiedadCountMock,
    },
  },
}));

import {
  getPropietarioById,
  getPropietarios,
  isPropietarioCedulaAvailable,
  isPropietarioDeletable,
  isPropietarioEmailAvailable,
} from "@/lib/propietarios/queries";

describe("propietarios queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getPropietarios aplica búsqueda y paginación", async () => {
    propietarioFindManyMock.mockResolvedValueOnce([]);
    propietarioCountMock.mockResolvedValueOnce(0);

    const result = await getPropietarios({ search: "   juan ", page: 2, pageSize: 5 });

    expect(propietarioFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [
            { nombre: { contains: "juan", mode: "insensitive" } },
            { cedula: { contains: "juan", mode: "insensitive" } },
            { email: { contains: "juan", mode: "insensitive" } },
          ],
        },
        skip: 5,
        take: 5,
      })
    );
    expect(result).toEqual({
      propietarios: [],
      total: 0,
      page: 2,
      pageSize: 5,
    });
  });

  it("getPropietarioById incluye propiedades y conteos", async () => {
    propietarioFindUniqueMock.mockResolvedValueOnce({ id: "prop-1" });

    const result = await getPropietarioById("prop-1");

    expect(result).toEqual({ id: "prop-1" });
    expect(propietarioFindUniqueMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "prop-1" },
      })
    );
  });

  it("isPropietarioCedulaAvailable ignora cédula vacía y detecta duplicados", async () => {
    propietarioFindUniqueMock.mockResolvedValueOnce({ id: "prop-2" });

    expect(await isPropietarioCedulaAvailable("   ")).toBe(true);
    expect(await isPropietarioCedulaAvailable("001-1234567-8")).toBe(false);
    expect(propietarioFindUniqueMock).toHaveBeenCalledWith({
      where: { cedula: "001-1234567-8" },
      select: { id: true },
    });
  });

  it("isPropietarioEmailAvailable normaliza email y excluye id actual", async () => {
    propietarioFindUniqueMock.mockResolvedValueOnce({ id: "prop-3" });

    const available = await isPropietarioEmailAvailable("  OWNER@MAIL.COM  ", "prop-3");

    expect(available).toBe(true);
    expect(propietarioFindUniqueMock).toHaveBeenCalledWith({
      where: { email: "owner@mail.com" },
      select: { id: true },
    });
  });

  it("isPropietarioDeletable bloquea cuando hay propiedades asociadas", async () => {
    propiedadCountMock.mockResolvedValueOnce(2);
    propiedadCountMock.mockResolvedValueOnce(0);

    expect(await isPropietarioDeletable("prop-10")).toBe(false);
    expect(await isPropietarioDeletable("prop-11")).toBe(true);

    expect(propiedadCountMock).toHaveBeenNthCalledWith(1, {
      where: { propietarioId: "prop-10" },
    });
  });
});
