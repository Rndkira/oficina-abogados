import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  authMock,
  hashMock,
  revalidatePathMock,
  redirectMock,
  forbiddenMock,
  usuarioCreateMock,
  usuarioUpdateMock,
  getUsuarioByIdMock,
  isEmailAvailableMock,
} = vi.hoisted(() => ({
  authMock: vi.fn(),
  hashMock: vi.fn(),
  revalidatePathMock: vi.fn(),
  redirectMock: vi.fn(),
  forbiddenMock: vi.fn(() => {
    throw new Error("FORBIDDEN");
  }),
  usuarioCreateMock: vi.fn(),
  usuarioUpdateMock: vi.fn(),
  getUsuarioByIdMock: vi.fn(),
  isEmailAvailableMock: vi.fn(),
}));

vi.mock("bcryptjs", () => ({
  default: {
    hash: hashMock,
  },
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
    usuario: {
      create: usuarioCreateMock,
      update: usuarioUpdateMock,
    },
  },
}));

vi.mock("@/lib/usuarios/queries", () => ({
  getUsuarioById: getUsuarioByIdMock,
  isUsuarioEmailAvailable: isEmailAvailableMock,
}));

import { createUsuario, setUsuarioActivo, updateUsuario } from "@/lib/usuarios/actions";

function buildFormData(overrides: Record<string, string> = {}) {
  const formData = new FormData();
  const values = {
    nombre: "Ana Pérez",
    email: "ana@demo.com",
    rol: "ABOGADO",
    activo: "true",
    password: "12345678",
    ...overrides,
  };

  Object.entries(values).forEach(([key, value]) => {
    formData.set(key, value);
  });

  return formData;
}

describe("usuarios actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    isEmailAvailableMock.mockResolvedValue(true);
    hashMock.mockResolvedValue("hash-123");
  });

  it("create usa forbidden para rol sin permiso", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ab-1", rol: "ABOGADO" } });

    await expect(createUsuario(undefined, buildFormData())).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
    expect(usuarioCreateMock).not.toHaveBeenCalled();
  });

  it("create retorna error de validación cuando falta nombre", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });

    const state = await createUsuario(undefined, buildFormData({ nombre: " " }));

    expect(state?.fieldErrors?.nombre).toContain("requerido");
    expect(usuarioCreateMock).not.toHaveBeenCalled();
  });

  it("create retorna conflicto por email duplicado", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });
    isEmailAvailableMock.mockResolvedValueOnce(false);

    const state = await createUsuario(undefined, buildFormData());

    expect(state?.fieldErrors?.email).toContain("registrado");
    expect(usuarioCreateMock).not.toHaveBeenCalled();
  });

  it("create no permite que ADMIN cree SUPER_ADMIN", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });

    await expect(createUsuario(undefined, buildFormData({ rol: "SUPER_ADMIN" }))).rejects.toThrow("FORBIDDEN");
    expect(usuarioCreateMock).not.toHaveBeenCalled();
  });

  it("create exitoso hace hash, guarda y redirige", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "sa-1", rol: "SUPER_ADMIN" } });

    await createUsuario(undefined, buildFormData());

    expect(hashMock).toHaveBeenCalledWith("12345678", 12);
    expect(usuarioCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          nombre: "Ana Pérez",
          email: "ana@demo.com",
          password: "hash-123",
        }),
      })
    );
    expect(revalidatePathMock).toHaveBeenCalledWith("/usuarios");
    expect(redirectMock).toHaveBeenCalledWith("/usuarios");
  });

  it("update retorna error cuando usuario no existe", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });
    getUsuarioByIdMock.mockResolvedValueOnce(null);

    const state = await updateUsuario("usr-x", undefined, buildFormData());

    expect(state?.error).toContain("no existe");
    expect(usuarioUpdateMock).not.toHaveBeenCalled();
  });

  it("update bloquea a ADMIN sobre SUPER_ADMIN", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });
    getUsuarioByIdMock.mockResolvedValueOnce({ id: "usr-1", rol: "SUPER_ADMIN" });

    await expect(updateUsuario("usr-1", undefined, buildFormData())).rejects.toThrow("FORBIDDEN");
    expect(usuarioUpdateMock).not.toHaveBeenCalled();
  });

  it("update conserva contraseña cuando viene vacía", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "sa-1", rol: "SUPER_ADMIN" } });
    getUsuarioByIdMock.mockResolvedValueOnce({ id: "usr-1", rol: "ADMIN" });

    await updateUsuario("usr-1", undefined, buildFormData({ password: " " }));

    expect(hashMock).not.toHaveBeenCalled();
    expect(usuarioUpdateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "usr-1" },
        data: expect.not.objectContaining({ password: expect.anything() }),
      })
    );
  });

  it("setUsuarioActivo desactiva cuando tiene permisos", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "sa-1", rol: "SUPER_ADMIN" } });
    getUsuarioByIdMock.mockResolvedValueOnce({ id: "usr-1", rol: "SUPER_ADMIN" });

    await setUsuarioActivo("usr-1", false);

    expect(usuarioUpdateMock).toHaveBeenCalledWith({
      where: { id: "usr-1" },
      data: { activo: false },
    });
    expect(revalidatePathMock).toHaveBeenCalledWith("/usuarios");
  });
});
