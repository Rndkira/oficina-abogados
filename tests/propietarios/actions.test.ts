import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  authMock,
  revalidatePathMock,
  redirectMock,
  forbiddenMock,
  propietarioCreateMock,
  propietarioUpdateMock,
  propietarioDeleteMock,
  getByIdMock,
  isCedulaAvailableMock,
  isEmailAvailableMock,
  isDeletableMock,
} = vi.hoisted(() => ({
  authMock: vi.fn(),
  revalidatePathMock: vi.fn(),
  redirectMock: vi.fn(),
  forbiddenMock: vi.fn(() => {
    throw new Error("FORBIDDEN");
  }),
  propietarioCreateMock: vi.fn(),
  propietarioUpdateMock: vi.fn(),
  propietarioDeleteMock: vi.fn(),
  getByIdMock: vi.fn(),
  isCedulaAvailableMock: vi.fn(),
  isEmailAvailableMock: vi.fn(),
  isDeletableMock: vi.fn(),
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
    propietario: {
      create: propietarioCreateMock,
      update: propietarioUpdateMock,
      delete: propietarioDeleteMock,
    },
  },
}));

vi.mock("@/lib/propietarios/queries", () => ({
  getPropietarioById: getByIdMock,
  isPropietarioCedulaAvailable: isCedulaAvailableMock,
  isPropietarioEmailAvailable: isEmailAvailableMock,
  isPropietarioDeletable: isDeletableMock,
}));

import {
  createPropietario,
  deletePropietario,
  updatePropietario,
} from "@/lib/propietarios/actions";

function buildFormData(overrides: Record<string, string> = {}) {
  const formData = new FormData();
  const values = {
    nombre: "Juan Pérez",
    cedula: "001-1234567-8",
    email: "propietario@demo.com",
    telefono: "809-555-1000",
    direccion: "Gazcue",
    notas: "VIP",
    ...overrides,
  };

  Object.entries(values).forEach(([key, value]) => {
    formData.set(key, value);
  });

  return formData;
}

describe("propietarios actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    isCedulaAvailableMock.mockResolvedValue(true);
    isEmailAvailableMock.mockResolvedValue(true);
    isDeletableMock.mockResolvedValue(true);
  });

  it("create usa forbidden para rol sin permiso", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "inv-1", rol: "INVITADO" } });

    await expect(createPropietario(undefined, buildFormData())).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
    expect(propietarioCreateMock).not.toHaveBeenCalled();
  });

  it("create retorna fieldErrors cuando el schema falla", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });

    const state = await createPropietario(undefined, buildFormData({ nombre: " " }));

    expect(state?.fieldErrors?.nombre).toContain("requerido");
    expect(propietarioCreateMock).not.toHaveBeenCalled();
  });

  it("create retorna conflicto por cédula duplicada", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });
    isCedulaAvailableMock.mockResolvedValueOnce(false);

    const state = await createPropietario(undefined, buildFormData());

    expect(state?.fieldErrors?.cedula).toContain("registrada");
    expect(propietarioCreateMock).not.toHaveBeenCalled();
  });

  it("create exitoso revalida y redirige", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });
    propietarioCreateMock.mockResolvedValueOnce({ id: "prop-1" });

    await createPropietario(undefined, buildFormData());

    expect(propietarioCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ nombre: "Juan Pérez" }),
      })
    );
    expect(revalidatePathMock).toHaveBeenCalledWith("/propietarios");
    expect(redirectMock).toHaveBeenCalledWith("/propietarios/prop-1");
  });

  it("update retorna error cuando el propietario no existe", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });
    getByIdMock.mockResolvedValueOnce(null);

    const state = await updatePropietario("prop-x", undefined, buildFormData());

    expect(state?.error).toContain("no existe");
    expect(propietarioUpdateMock).not.toHaveBeenCalled();
  });

  it("update usa forbidden para rol sin permiso", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "inv-1", rol: "INVITADO" } });
    getByIdMock.mockResolvedValueOnce({ id: "prop-1" });

    await expect(updatePropietario("prop-1", undefined, buildFormData())).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
    expect(propietarioUpdateMock).not.toHaveBeenCalled();
  });

  it("update retorna conflicto por email duplicado", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });
    getByIdMock.mockResolvedValueOnce({ id: "prop-1" });
    isEmailAvailableMock.mockResolvedValueOnce(false);

    const state = await updatePropietario("prop-1", undefined, buildFormData());

    expect(state?.fieldErrors?.email).toContain("registrado");
    expect(propietarioUpdateMock).not.toHaveBeenCalled();
  });

  it("update exitoso revalida listado y detalle", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ab-1", rol: "ABOGADO" } });
    getByIdMock.mockResolvedValueOnce({ id: "prop-1" });

    await updatePropietario("prop-1", undefined, buildFormData({ nombre: "Juan Actualizado" }));

    expect(propietarioUpdateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "prop-1" },
        data: expect.objectContaining({ nombre: "Juan Actualizado" }),
      })
    );
    expect(revalidatePathMock).toHaveBeenCalledWith("/propietarios");
    expect(revalidatePathMock).toHaveBeenCalledWith("/propietarios/prop-1");
    expect(redirectMock).toHaveBeenCalledWith("/propietarios/prop-1");
  });

  it("delete usa forbidden para rol sin permiso", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ab-1", rol: "ABOGADO" } });

    await expect(deletePropietario("prop-1", undefined, new FormData())).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
    expect(propietarioDeleteMock).not.toHaveBeenCalled();
  });

  it("delete retorna error de negocio por dependencias", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });
    isDeletableMock.mockResolvedValueOnce(false);

    const state = await deletePropietario("prop-1", undefined, new FormData());

    expect(state?.error).toContain("propiedades asociadas");
    expect(propietarioDeleteMock).not.toHaveBeenCalled();
  });

  it("delete exitoso elimina, revalida y redirige", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "sa-1", rol: "SUPER_ADMIN" } });

    await deletePropietario("prop-1", undefined, new FormData());

    expect(propietarioDeleteMock).toHaveBeenCalledWith({ where: { id: "prop-1" } });
    expect(revalidatePathMock).toHaveBeenCalledWith("/propietarios");
    expect(redirectMock).toHaveBeenCalledWith("/propietarios");
  });
});
