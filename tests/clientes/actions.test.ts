import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  authMock,
  revalidatePathMock,
  redirectMock,
  createMock,
  updateMock,
  deleteMock,
  countCasosMock,
  findByCedulaMock,
  findByRncMock,
  findByIdMock,
  canEditClienteMock,
  canCreateClienteMock,
  canDeleteClienteMock,
} = vi.hoisted(() => ({
  authMock: vi.fn(),
  revalidatePathMock: vi.fn(),
  redirectMock: vi.fn(),
  createMock: vi.fn(),
  updateMock: vi.fn(),
  deleteMock: vi.fn(),
  countCasosMock: vi.fn(),
  findByCedulaMock: vi.fn(),
  findByRncMock: vi.fn(),
  findByIdMock: vi.fn(),
  canEditClienteMock: vi.fn(),
  canCreateClienteMock: vi.fn(),
  canDeleteClienteMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}));

vi.mock("next/cache", () => ({
  revalidatePath: revalidatePathMock,
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    clienteLegal: {
      create: createMock,
      update: updateMock,
      delete: deleteMock,
      findFirst: (args: { where: { cedula?: string; rnc?: string } }) => {
        if (args.where.cedula) {
          return findByCedulaMock(args);
        }
        if (args.where.rnc) {
          return findByRncMock(args);
        }
        return findByIdMock(args);
      },
      findUnique: findByIdMock,
    },
    caso: {
      count: countCasosMock,
    },
  },
}));

vi.mock("@/lib/clientes/permissions", () => ({
  canEditCliente: canEditClienteMock,
  canCreateCliente: canCreateClienteMock,
  canDeleteCliente: canDeleteClienteMock,
}));

import {
  actualizarCliente,
  crearCliente,
  eliminarCliente,
} from "@/app/(app)/clientes/actions";

function buildFormData(overrides: Record<string, string> = {}) {
  const formData = new FormData();
  const data: Record<string, string> = {
    nombre: "Cliente Demo",
    tipo: "PERSONA_FISICA",
    cedula: "00112345678",
    rnc: "",
    telefono: "8090000000",
    email: "cliente@demo.com",
    direccion: "Santo Domingo",
    notas: "",
    propietarioId: "",
    inquilinoId: "",
    ...overrides,
  };

  Object.entries(data).forEach(([key, value]) => {
    formData.set(key, value);
  });

  return formData;
}

describe("clientes actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    canCreateClienteMock.mockReturnValue(true);
    canDeleteClienteMock.mockReturnValue(true);
  });

  it("crear exitoso redirige al detalle", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "admin-1", rol: "ADMIN" } });
    findByCedulaMock.mockResolvedValueOnce(null);
    findByRncMock.mockResolvedValueOnce(null);
    createMock.mockResolvedValueOnce({ id: "cli-1" });

    await crearCliente(undefined, buildFormData());

    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          nombre: "Cliente Demo",
          cedula: "00112345678",
        }),
      })
    );
    expect(revalidatePathMock).toHaveBeenCalledWith("/clientes");
    expect(redirectMock).toHaveBeenCalledWith("/clientes/cli-1");
  });

  it("retorna error por unicidad de cédula", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "admin-1", rol: "ADMIN" } });
    findByCedulaMock.mockResolvedValueOnce({ id: "otro" });

    const result = await crearCliente(undefined, buildFormData());

    expect(result?.fieldErrors?.cedula).toContain("ya está registrada");
    expect(createMock).not.toHaveBeenCalled();
  });

  it("valida nombre requerido al crear", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "admin-1", rol: "ADMIN" } });

    const result = await crearCliente(undefined, buildFormData({ nombre: "" }));

    expect(result?.fieldErrors?.nombre).toContain("requerido");
    expect(createMock).not.toHaveBeenCalled();
  });

  it("ASISTENTE no puede crear", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "as-1", rol: "ASISTENTE" } });
    canCreateClienteMock.mockReturnValueOnce(false);

    const result = await crearCliente(undefined, buildFormData());

    expect(result?.error).toContain("No tienes permisos");
    expect(createMock).not.toHaveBeenCalled();
  });

  it("eliminar con casos activos falla", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "admin-1", rol: "ADMIN" } });
    countCasosMock.mockResolvedValueOnce(1);

    const result = await eliminarCliente("cli-1", undefined, new FormData());

    expect(result?.error).toContain("casos activos");
    expect(deleteMock).not.toHaveBeenCalled();
  });

  it("ADMIN elimina cliente sin casos activos", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "admin-1", rol: "ADMIN" } });
    countCasosMock.mockResolvedValueOnce(0);

    await eliminarCliente("cli-1", undefined, new FormData());

    expect(deleteMock).toHaveBeenCalledWith({
      where: { id: "cli-1" },
    });
    expect(revalidatePathMock).toHaveBeenCalledWith("/clientes");
    expect(redirectMock).toHaveBeenCalledWith("/clientes");
  });

  it("actualizar valida permiso con canEditCliente", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ab-1", rol: "ABOGADO" } });
    findByIdMock.mockResolvedValueOnce({ id: "cli-1" });
    canEditClienteMock.mockResolvedValueOnce(false);

    const result = await actualizarCliente("cli-1", undefined, buildFormData());

    expect(result?.error).toContain("No tienes permisos");
    expect(updateMock).not.toHaveBeenCalled();
    expect(canEditClienteMock).toHaveBeenCalledWith("ab-1", "cli-1", "ABOGADO");
  });

  it("actualizar exitoso redirige al detalle", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "admin-1", rol: "ADMIN" } });
    findByIdMock.mockResolvedValueOnce({ id: "cli-1" });
    canEditClienteMock.mockResolvedValueOnce(true);
    findByCedulaMock.mockResolvedValueOnce(null);
    findByRncMock.mockResolvedValueOnce(null);

    await actualizarCliente("cli-1", undefined, buildFormData({ nombre: "Cliente Editado" }));

    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "cli-1" },
        data: expect.objectContaining({ nombre: "Cliente Editado" }),
      })
    );
    expect(redirectMock).toHaveBeenCalledWith("/clientes/cli-1");
  });

  it("actualizar retorna conflicto por cédula duplicada", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "admin-1", rol: "ADMIN" } });
    findByIdMock.mockResolvedValueOnce({ id: "cli-1" });
    canEditClienteMock.mockResolvedValueOnce(true);
    findByCedulaMock.mockResolvedValueOnce({ id: "otro" });

    const result = await actualizarCliente("cli-1", undefined, buildFormData());

    expect(result?.fieldErrors?.cedula).toContain("ya está registrada");
    expect(updateMock).not.toHaveBeenCalled();
  });
});
