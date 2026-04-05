import { beforeEach, describe, expect, it, vi } from "vitest";

const { casoFindFirstMock } = vi.hoisted(() => ({
  casoFindFirstMock: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    caso: {
      findFirst: casoFindFirstMock,
    },
  },
}));

import {
  canCreateCliente,
  canDeleteCliente,
  canEditCliente,
} from "@/lib/clientes/permissions";

describe("clientes permissions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("ASISTENTE no puede crear", () => {
    expect(canCreateCliente("ASISTENTE")).toBe(false);
  });

  it("ADMIN puede editar", async () => {
    const result = await canEditCliente("admin-1", "cli-1", "ADMIN");

    expect(result).toBe(true);
    expect(casoFindFirstMock).not.toHaveBeenCalled();
  });

  it("ABOGADO con caso puede editar", async () => {
    casoFindFirstMock.mockResolvedValueOnce({ id: "c1" });

    const result = await canEditCliente("ab-1", "cli-1", "ABOGADO");

    expect(result).toBe(true);
    expect(casoFindFirstMock).toHaveBeenCalledWith({
      where: {
        abogadoId: "ab-1",
        clienteId: "cli-1",
      },
      select: { id: true },
    });
  });

  it("ABOGADO sin caso no puede editar", async () => {
    casoFindFirstMock.mockResolvedValueOnce(null);

    const result = await canEditCliente("ab-2", "cli-2", "ABOGADO");

    expect(result).toBe(false);
  });

  it("ASISTENTE no puede eliminar", () => {
    expect(canDeleteCliente("ASISTENTE")).toBe(false);
  });
});
