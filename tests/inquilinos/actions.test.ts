import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  authMock,
  revalidatePathMock,
  redirectMock,
  forbiddenMock,
  inquilinoCreateMock,
  inquilinoUpdateMock,
  inquilinoDeleteMock,
  getByIdMock,
  isCedulaAvailableMock,
  hasActiveContractsMock,
} = vi.hoisted(() => ({
  authMock: vi.fn(),
  revalidatePathMock: vi.fn(),
  redirectMock: vi.fn(),
  forbiddenMock: vi.fn(() => {
    throw new Error("FORBIDDEN");
  }),
  inquilinoCreateMock: vi.fn(),
  inquilinoUpdateMock: vi.fn(),
  inquilinoDeleteMock: vi.fn(),
  getByIdMock: vi.fn(),
  isCedulaAvailableMock: vi.fn(),
  hasActiveContractsMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}));

vi.mock("next/cache", () => ({
  revalidatePath: revalidatePathMock,
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
  forbidden: forbiddenMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    inquilino: {
      create: inquilinoCreateMock,
      update: inquilinoUpdateMock,
      delete: inquilinoDeleteMock,
    },
  },
}));

vi.mock("@/lib/inquilinos/queries", () => ({
  getInquilinoById: getByIdMock,
  isInquilinoCedulaAvailable: isCedulaAvailableMock,
  hasInquilinoActiveContracts: hasActiveContractsMock,
}));

import { createInquilino, deleteInquilino, updateInquilino } from "@/lib/inquilinos/actions";

function buildFormData(overrides: Record<string, string> = {}) {
  const formData = new FormData();
  const values = {
    nombre: "María López",
    cedula: "402-1234567-1",
    telefono: "809-555-2000",
    email: "inquilino@demo.com",
    direccion: "Piantini",
    trabajo: "Diseñadora",
    notas: "Buen historial",
    ...overrides,
  };

  Object.entries(values).forEach(([key, value]) => {
    formData.set(key, value);
  });

  return formData;
}

describe("inquilinos actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    isCedulaAvailableMock.mockResolvedValue(true);
    hasActiveContractsMock.mockResolvedValue(false);
  });

  it("create usa forbidden para rol sin permiso", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "inv-1", rol: "INVITADO" } });

    await expect(createInquilino(undefined, buildFormData())).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
    expect(inquilinoCreateMock).not.toHaveBeenCalled();
  });

  it("create retorna fieldErrors cuando el schema falla", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });

    const state = await createInquilino(undefined, buildFormData({ nombre: " " }));

    expect(state?.fieldErrors?.nombre).toContain("requerido");
    expect(inquilinoCreateMock).not.toHaveBeenCalled();
  });

  it("create retorna conflicto por cédula duplicada", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });
    isCedulaAvailableMock.mockResolvedValueOnce(false);

    const state = await createInquilino(undefined, buildFormData());

    expect(state?.fieldErrors?.cedula).toContain("registrada");
    expect(inquilinoCreateMock).not.toHaveBeenCalled();
  });

  it("create exitoso revalida y redirige", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "as-1", rol: "ASISTENTE" } });
    inquilinoCreateMock.mockResolvedValueOnce({ id: "inq-1" });

    await createInquilino(undefined, buildFormData());

    expect(inquilinoCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ nombre: "María López" }),
      })
    );
    expect(revalidatePathMock).toHaveBeenCalledWith("/inquilinos");
    expect(redirectMock).toHaveBeenCalledWith("/inquilinos/inq-1");
  });

  it("update retorna error cuando el inquilino no existe", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });
    getByIdMock.mockResolvedValueOnce(null);

    const state = await updateInquilino("inq-x", undefined, buildFormData());

    expect(state?.error).toContain("no existe");
    expect(inquilinoUpdateMock).not.toHaveBeenCalled();
  });

  it("update usa forbidden para rol sin permiso", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "inv-1", rol: "INVITADO" } });
    getByIdMock.mockResolvedValueOnce({ id: "inq-1" });

    await expect(updateInquilino("inq-1", undefined, buildFormData())).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
    expect(inquilinoUpdateMock).not.toHaveBeenCalled();
  });

  it("update retorna conflicto por cédula duplicada", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });
    getByIdMock.mockResolvedValueOnce({ id: "inq-1" });
    isCedulaAvailableMock.mockResolvedValueOnce(false);

    const state = await updateInquilino("inq-1", undefined, buildFormData());

    expect(state?.fieldErrors?.cedula).toContain("registrada");
    expect(inquilinoUpdateMock).not.toHaveBeenCalled();
  });

  it("update exitoso revalida listado y detalle", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ab-1", rol: "ABOGADO" } });
    getByIdMock.mockResolvedValueOnce({ id: "inq-1" });

    await updateInquilino("inq-1", undefined, buildFormData({ nombre: "María Editada" }));

    expect(inquilinoUpdateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "inq-1" },
        data: expect.objectContaining({ nombre: "María Editada" }),
      })
    );
    expect(revalidatePathMock).toHaveBeenCalledWith("/inquilinos");
    expect(revalidatePathMock).toHaveBeenCalledWith("/inquilinos/inq-1");
    expect(redirectMock).toHaveBeenCalledWith("/inquilinos/inq-1");
  });

  it("delete usa forbidden para rol sin permiso", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "as-1", rol: "ASISTENTE" } });

    await expect(deleteInquilino("inq-1", undefined, new FormData())).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
    expect(inquilinoDeleteMock).not.toHaveBeenCalled();
  });

  it("delete retorna error por contratos activos", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });
    hasActiveContractsMock.mockResolvedValueOnce(true);

    const state = await deleteInquilino("inq-1", undefined, new FormData());

    expect(state?.error).toContain("contratos activos");
    expect(inquilinoDeleteMock).not.toHaveBeenCalled();
  });

  it("delete exitoso elimina, revalida y redirige", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "sa-1", rol: "SUPER_ADMIN" } });

    await deleteInquilino("inq-1", undefined, new FormData());

    expect(inquilinoDeleteMock).toHaveBeenCalledWith({ where: { id: "inq-1" } });
    expect(revalidatePathMock).toHaveBeenCalledWith("/inquilinos");
    expect(redirectMock).toHaveBeenCalledWith("/inquilinos");
  });
});
