import { beforeEach, describe, expect, it, vi } from "vitest";

const { usuarioFindManyMock, usuarioCountMock, usuarioFindUniqueMock } = vi.hoisted(() => ({
  usuarioFindManyMock: vi.fn(),
  usuarioCountMock: vi.fn(),
  usuarioFindUniqueMock: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    usuario: {
      findMany: usuarioFindManyMock,
      count: usuarioCountMock,
      findUnique: usuarioFindUniqueMock,
    },
  },
}));

import { getUsuarioById, getUsuarios, isUsuarioEmailAvailable } from "@/lib/usuarios/queries";

describe("usuarios queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getUsuarios aplica búsqueda, filtros y paginación", async () => {
    usuarioFindManyMock.mockResolvedValueOnce([]);
    usuarioCountMock.mockResolvedValueOnce(0);

    const result = await getUsuarios({
      search: "  ANA ",
      rol: "ADMIN",
      activo: true,
      page: 2,
      pageSize: 5,
    });

    expect(usuarioFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          rol: "ADMIN",
          activo: true,
          OR: [
            { nombre: { contains: "ANA", mode: "insensitive" } },
            { email: { contains: "ANA", mode: "insensitive" } },
          ],
        },
        skip: 5,
        take: 5,
      })
    );
    expect(result).toEqual({
      usuarios: [],
      total: 0,
      page: 2,
      pageSize: 5,
    });
  });

  it("getUsuarioById selecciona campos administrativos", async () => {
    usuarioFindUniqueMock.mockResolvedValueOnce({ id: "usr-1" });

    const result = await getUsuarioById("usr-1");

    expect(result).toEqual({ id: "usr-1" });
    expect(usuarioFindUniqueMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "usr-1" },
      })
    );
  });

  it("isUsuarioEmailAvailable normaliza email y respeta id actual", async () => {
    usuarioFindUniqueMock.mockResolvedValueOnce({ id: "usr-2" });

    const available = await isUsuarioEmailAvailable("  ADMIN@MAIL.COM  ", "usr-2");

    expect(available).toBe(true);
    expect(usuarioFindUniqueMock).toHaveBeenCalledWith({
      where: { email: "admin@mail.com" },
      select: { id: true },
    });
  });
});
