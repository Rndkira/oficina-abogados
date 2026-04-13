import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  authMock,
  revalidatePathMock,
  redirectMock,
  forbiddenMock,
  getEligibleContratoByIdForUserMock,
  existsPagoDuplicateMock,
  pagoCreateMock,
} = vi.hoisted(() => ({
  authMock: vi.fn(),
  revalidatePathMock: vi.fn(),
  redirectMock: vi.fn(),
  forbiddenMock: vi.fn(() => {
    throw new Error("FORBIDDEN");
  }),
  getEligibleContratoByIdForUserMock: vi.fn(),
  existsPagoDuplicateMock: vi.fn(),
  pagoCreateMock: vi.fn(),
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

vi.mock("@/lib/pagos/queries", () => ({
  getEligibleContratoByIdForUser: getEligibleContratoByIdForUserMock,
  existsPagoDuplicate: existsPagoDuplicateMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    pago: {
      create: pagoCreateMock,
    },
  },
}));

import { createPago } from "@/lib/pagos/actions";

function buildFormData(overrides: Record<string, string> = {}) {
  const formData = new FormData();
  const values = {
    contratoId: "ct-1",
    mes: "4",
    anio: "2026",
    fechaVencimiento: "2026-04-10",
    fechaPago: "",
    estado: "PENDIENTE",
    notas: "Pago manual",
    recibo: "RCB-001",
    ...overrides,
  };

  Object.entries(values).forEach(([key, value]) => {
    formData.set(key, value);
  });

  return formData;
}

describe("pagos actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getEligibleContratoByIdForUserMock.mockResolvedValue({
      id: "ct-1",
      montoArriendo: 25000,
      comisionPct: 10,
    });
    existsPagoDuplicateMock.mockResolvedValue(false);
    pagoCreateMock.mockResolvedValue({ id: "pg-1" });
  });

  it("create usa forbidden para rol sin permiso", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "inv-1", rol: "INVITADO" } });

    await expect(createPago(undefined, buildFormData())).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
  });

  it("create retorna fieldErrors cuando la validación falla", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });

    const state = await createPago(undefined, buildFormData({ mes: "13" }));

    expect(state?.fieldErrors?.mes).toContain("entre 1 y 12");
    expect(pagoCreateMock).not.toHaveBeenCalled();
  });

  it("create bloquea cuando contrato no es elegible o no tiene acceso", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ab-1", rol: "ABOGADO" } });
    getEligibleContratoByIdForUserMock.mockResolvedValueOnce(null);

    const state = await createPago(undefined, buildFormData());

    expect(state?.fieldErrors?.contratoId).toContain("no existe");
    expect(pagoCreateMock).not.toHaveBeenCalled();
  });

  it("create bloquea duplicado por contratoId+mes+anio", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });
    existsPagoDuplicateMock.mockResolvedValueOnce(true);

    const state = await createPago(undefined, buildFormData());

    expect(state?.fieldErrors?.contratoId).toContain("mismo contrato, mes y año");
    expect(pagoCreateMock).not.toHaveBeenCalled();
  });

  it("create exitoso calcula montos server-side y redirige", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });

    await createPago(undefined, buildFormData());

    expect(pagoCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          contratoId: "ct-1",
          mes: 4,
          anio: 2026,
          montoBruto: 25000,
          comisionOficina: 2500,
          montoNeto: 22500,
        }),
      })
    );
    expect(revalidatePathMock).toHaveBeenCalledWith("/pagos");
    expect(redirectMock).toHaveBeenCalledWith("/pagos");
  });
});
