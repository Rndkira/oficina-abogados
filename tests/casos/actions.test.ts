import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  authMock,
  revalidatePathMock,
  redirectMock,
  forbiddenMock,
  getCasoByIdForUserMock,
  isCasoNumeroAvailableMock,
  existsClienteByIdMock,
  existsAbogadoActivoByIdMock,
  casoCreateMock,
  casoUpdateMock,
} = vi.hoisted(() => ({
  authMock: vi.fn(),
  revalidatePathMock: vi.fn(),
  redirectMock: vi.fn(),
  forbiddenMock: vi.fn(() => {
    throw new Error("FORBIDDEN");
  }),
  getCasoByIdForUserMock: vi.fn(),
  isCasoNumeroAvailableMock: vi.fn(),
  existsClienteByIdMock: vi.fn(),
  existsAbogadoActivoByIdMock: vi.fn(),
  casoCreateMock: vi.fn(),
  casoUpdateMock: vi.fn(),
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

vi.mock("@/lib/casos/queries", () => ({
  getCasoByIdForUser: getCasoByIdForUserMock,
  isCasoNumeroAvailable: isCasoNumeroAvailableMock,
  existsClienteById: existsClienteByIdMock,
  existsAbogadoActivoById: existsAbogadoActivoByIdMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    caso: {
      create: casoCreateMock,
      update: casoUpdateMock,
    },
  },
}));

import { createCaso, updateCaso } from "@/lib/casos/actions";

function buildFormData(overrides: Record<string, string> = {}) {
  const formData = new FormData();
  const values = {
    numero: "CAS-001",
    titulo: "Cobro de alquiler",
    tipo: "INMOBILIARIO",
    estado: "ABIERTO",
    descripcion: "Proceso de cobro",
    tribunal: "Cámara Civil",
    expediente: "EXP-001",
    fechaApertura: "2026-01-10",
    fechaCierre: "",
    notas: "Sin novedades",
    clienteId: "cl-1",
    abogadoId: "ab-1",
    ...overrides,
  };

  Object.entries(values).forEach(([key, value]) => {
    formData.set(key, value);
  });

  return formData;
}

describe("casos actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    existsClienteByIdMock.mockResolvedValue(true);
    existsAbogadoActivoByIdMock.mockResolvedValue(true);
    isCasoNumeroAvailableMock.mockResolvedValue(true);
  });

  it("create usa forbidden para rol sin permiso", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "inv-1", rol: "INVITADO" } });

    await expect(createCaso(undefined, buildFormData())).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
    expect(casoCreateMock).not.toHaveBeenCalled();
  });

  it("create retorna fieldErrors cuando falla schema", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });

    const state = await createCaso(undefined, buildFormData({ numero: "", titulo: " " }));

    expect(state?.fieldErrors?.numero).toContain("requerido");
    expect(state?.fieldErrors?.titulo).toContain("requerido");
    expect(casoCreateMock).not.toHaveBeenCalled();
  });

  it("create valida cliente existente", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });
    existsClienteByIdMock.mockResolvedValueOnce(false);

    const state = await createCaso(undefined, buildFormData());

    expect(state?.fieldErrors?.clienteId).toContain("no existe");
    expect(casoCreateMock).not.toHaveBeenCalled();
  });

  it("create fuerza abogadoId de sesión para no admin", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ab-9", rol: "ABOGADO" } });
    casoCreateMock.mockResolvedValueOnce({ id: "ca-1" });

    await createCaso(undefined, buildFormData({ abogadoId: "otro" }));

    expect(casoCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ abogadoId: "ab-9" }) })
    );
  });

  it("create exitoso revalida y redirige", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });
    casoCreateMock.mockResolvedValueOnce({ id: "ca-1" });

    await createCaso(undefined, buildFormData());

    expect(casoCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ numero: "CAS-001", clienteId: "cl-1", abogadoId: "ab-1" }),
      })
    );
    expect(revalidatePathMock).toHaveBeenCalledWith("/casos");
    expect(redirectMock).toHaveBeenCalledWith("/casos/ca-1");
  });

  it("update retorna error cuando no existe o no es accesible", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ab-1", rol: "ABOGADO" } });
    getCasoByIdForUserMock.mockResolvedValueOnce(null);

    const state = await updateCaso("ca-x", undefined, buildFormData());

    expect(state?.error).toContain("no existe");
    expect(casoUpdateMock).not.toHaveBeenCalled();
  });

  it("update valida unicidad de número", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });
    getCasoByIdForUserMock.mockResolvedValueOnce({ id: "ca-1" });
    isCasoNumeroAvailableMock.mockResolvedValueOnce(false);

    const state = await updateCaso("ca-1", undefined, buildFormData());

    expect(state?.fieldErrors?.numero).toContain("registrado");
    expect(casoUpdateMock).not.toHaveBeenCalled();
  });

  it("update exitoso revalida y redirige", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });
    getCasoByIdForUserMock.mockResolvedValueOnce({ id: "ca-1" });

    await updateCaso("ca-1", undefined, buildFormData({ titulo: "Caso actualizado" }));

    expect(casoUpdateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "ca-1" },
        data: expect.objectContaining({ titulo: "Caso actualizado" }),
      })
    );
    expect(revalidatePathMock).toHaveBeenCalledWith("/casos");
    expect(revalidatePathMock).toHaveBeenCalledWith("/casos/ca-1");
    expect(redirectMock).toHaveBeenCalledWith("/casos/ca-1");
  });
});
