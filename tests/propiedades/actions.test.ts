import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  authMock,
  createMock,
  updateMock,
  propietarioFindUniqueMock,
  abogadoFindUniqueMock,
  redirectMock,
  revalidatePathMock,
  getDetalleMock,
} = vi.hoisted(() => ({
  authMock: vi.fn(),
  createMock: vi.fn(),
  updateMock: vi.fn(),
  propietarioFindUniqueMock: vi.fn(),
  abogadoFindUniqueMock: vi.fn(),
  redirectMock: vi.fn(),
  revalidatePathMock: vi.fn(),
  getDetalleMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    propiedad: {
      create: createMock,
      update: updateMock,
    },
    propietario: {
      findUnique: propietarioFindUniqueMock,
    },
    usuario: {
      findUnique: abogadoFindUniqueMock,
    },
  },
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

vi.mock("next/cache", () => ({
  revalidatePath: revalidatePathMock,
}));

vi.mock("@/lib/propiedades/queries", () => ({
  getPropiedadDetalleForUser: getDetalleMock,
}));

import {
  createPropiedadAction,
  updatePropiedadAction,
} from "@/app/(app)/propiedades/actions";

function buildFormData(overrides: Record<string, string> = {}) {
  const formData = new FormData();
  const values: Record<string, string> = {
    nombre: "Casa Gazcue",
    tipo: "CASA",
    estado: "DISPONIBLE",
    direccion: "Calle 1",
    sector: "Gazcue",
    ciudad: "Santo Domingo",
    propietarioId: "pr-1",
    abogadoId: "ab-1",
    descripcion: "Amplia",
    metrosCuadrados: "120",
    habitaciones: "3",
    banos: "2",
    comisionPct: "10",
    ...overrides,
  };

  Object.entries(values).forEach(([key, value]) => {
    if (value !== "") {
      formData.set(key, value);
    }
  });

  return formData;
}

describe("propiedades actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("crea propiedad válida y redirige al detalle", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "admin-1", rol: "ADMIN", nombre: "Admin" } });
    propietarioFindUniqueMock.mockResolvedValueOnce({ id: "pr-1" });
    abogadoFindUniqueMock.mockResolvedValueOnce({ id: "ab-1" });
    createMock.mockResolvedValueOnce({ id: "prop-1" });

    await createPropiedadAction(undefined, buildFormData());

    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          nombre: "Casa Gazcue",
          tipo: "CASA",
          estado: "DISPONIBLE",
          propietarioId: "pr-1",
          abogadoId: "ab-1",
        }),
      })
    );
    expect(revalidatePathMock).toHaveBeenCalledWith("/propiedades");
    expect(redirectMock).toHaveBeenCalledWith("/propiedades/prop-1");
  });

  it("fuerza abogadoId para rol ABOGADO", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ab-9", rol: "ABOGADO", nombre: "Lic" } });
    propietarioFindUniqueMock.mockResolvedValueOnce({ id: "pr-1" });
    createMock.mockResolvedValueOnce({ id: "prop-2" });

    await createPropiedadAction(undefined, buildFormData({ abogadoId: "otro" }));

    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ abogadoId: "ab-9" }),
      })
    );
  });

  it("retorna errores cuando faltan campos requeridos", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "admin-1", rol: "ADMIN", nombre: "Admin" } });

    const state = await createPropiedadAction(
      undefined,
      buildFormData({ nombre: "", direccion: "", propietarioId: "" })
    );

    expect(state?.fieldErrors).toMatchObject({
      nombre: expect.any(String),
      direccion: expect.any(String),
      propietarioId: expect.any(String),
    });
    expect(createMock).not.toHaveBeenCalled();
  });

  it("bloquea edición cuando ABOGADO intenta editar propiedad ajena", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ab-1", rol: "ABOGADO", nombre: "Lic" } });
    getDetalleMock.mockResolvedValueOnce(null);

    const state = await updatePropiedadAction("prop-x", undefined, buildFormData());

    expect(state?.error).toContain("No tienes permiso");
    expect(updateMock).not.toHaveBeenCalled();
  });

  it("actualiza propiedad y redirige en edición exitosa", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "admin-1", rol: "ADMIN", nombre: "Admin" } });
    getDetalleMock.mockResolvedValueOnce({ id: "prop-1" });
    updateMock.mockResolvedValueOnce({ id: "prop-1" });

    await updatePropiedadAction("prop-1", undefined, buildFormData({ nombre: "Casa Actualizada" }));

    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "prop-1" },
        data: expect.objectContaining({ nombre: "Casa Actualizada" }),
      })
    );
    expect(revalidatePathMock).toHaveBeenCalledWith("/propiedades");
    expect(revalidatePathMock).toHaveBeenCalledWith("/propiedades/prop-1");
    expect(redirectMock).toHaveBeenCalledWith("/propiedades/prop-1");
  });
});
