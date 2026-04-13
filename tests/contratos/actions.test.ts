import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  authMock,
  revalidatePathMock,
  redirectMock,
  forbiddenMock,
  inquilinoFindUniqueMock,
  usuarioFindUniqueMock,
  getAssignablePropiedadMock,
  getContratoByIdForUserMock,
  hasPropiedadActiveContractMock,
  isContratoNumeroAvailableMock,
  txContratoCreateMock,
  txContratoUpdateMock,
  txContratoCountMock,
  txPropiedadUpdateMock,
  transactionMock,
} = vi.hoisted(() => ({
  authMock: vi.fn(),
  revalidatePathMock: vi.fn(),
  redirectMock: vi.fn(),
  forbiddenMock: vi.fn(() => {
    throw new Error("FORBIDDEN");
  }),
  inquilinoFindUniqueMock: vi.fn(),
  usuarioFindUniqueMock: vi.fn(),
  getAssignablePropiedadMock: vi.fn(),
  getContratoByIdForUserMock: vi.fn(),
  hasPropiedadActiveContractMock: vi.fn(),
  isContratoNumeroAvailableMock: vi.fn(),
  txContratoCreateMock: vi.fn(),
  txContratoUpdateMock: vi.fn(),
  txContratoCountMock: vi.fn(),
  txPropiedadUpdateMock: vi.fn(),
  transactionMock: vi.fn(),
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

vi.mock("@/lib/contratos/queries", () => ({
  getAssignablePropiedadByIdForUser: getAssignablePropiedadMock,
  getContratoByIdForUser: getContratoByIdForUserMock,
  hasPropiedadActiveContract: hasPropiedadActiveContractMock,
  isContratoNumeroAvailable: isContratoNumeroAvailableMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    inquilino: {
      findUnique: inquilinoFindUniqueMock,
    },
    usuario: {
      findUnique: usuarioFindUniqueMock,
    },
    $transaction: transactionMock,
  },
}));

import { createContrato, updateContrato } from "@/lib/contratos/actions";

function buildFormData(overrides: Record<string, string> = {}) {
  const formData = new FormData();
  const values = {
    numero: "CT-001",
    estado: "ACTIVO",
    fechaInicio: "2026-01-01",
    fechaFin: "2026-12-31",
    montoArriendo: "25000",
    comisionPct: "10",
    deposito: "25000",
    clausulas: "Pago mensual",
    propiedadId: "prop-1",
    inquilinoId: "inq-1",
    abogadoId: "ab-1",
    ...overrides,
  };

  Object.entries(values).forEach(([key, value]) => {
    formData.set(key, value);
  });

  return formData;
}

describe("contratos actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    transactionMock.mockImplementation(async (cb: (tx: unknown) => Promise<unknown>) =>
      cb({
        contrato: {
          create: txContratoCreateMock,
          update: txContratoUpdateMock,
          count: txContratoCountMock,
        },
        propiedad: {
          update: txPropiedadUpdateMock,
        },
      })
    );

    getAssignablePropiedadMock.mockResolvedValue({ id: "prop-1", abogadoId: "ab-1" });
    inquilinoFindUniqueMock.mockResolvedValue({ id: "inq-1" });
    usuarioFindUniqueMock.mockResolvedValue({ id: "ab-1", activo: true });
    isContratoNumeroAvailableMock.mockResolvedValue(true);
    hasPropiedadActiveContractMock.mockResolvedValue(false);
    txContratoCountMock.mockResolvedValue(1);
  });

  it("create usa forbidden para rol sin permiso", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "inv-1", rol: "INVITADO" } });

    await expect(createContrato(undefined, buildFormData())).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
  });

  it("create retorna fieldErrors cuando la validación falla", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });

    const state = await createContrato(undefined, buildFormData({ numero: "", montoArriendo: "0" }));

    expect(state?.fieldErrors?.numero).toContain("requerido");
    expect(state?.fieldErrors?.montoArriendo).toContain("mayor");
    expect(txContratoCreateMock).not.toHaveBeenCalled();
  });

  it("create bloquea cuando la propiedad ya tiene contrato activo", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });
    hasPropiedadActiveContractMock.mockResolvedValueOnce(true);

    const state = await createContrato(undefined, buildFormData());

    expect(state?.fieldErrors?.propiedadId).toContain("activo");
    expect(txContratoCreateMock).not.toHaveBeenCalled();
  });

  it("create exitoso crea contrato, sincroniza propiedad y redirige", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });
    txContratoCreateMock.mockResolvedValueOnce({ id: "ct-1" });

    await createContrato(undefined, buildFormData());

    expect(txContratoCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ numero: "CT-001", propiedadId: "prop-1" }),
      })
    );
    expect(txPropiedadUpdateMock).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "prop-1" }, data: { estado: "ARRENDADA" } })
    );
    expect(revalidatePathMock).toHaveBeenCalledWith("/contratos");
    expect(redirectMock).toHaveBeenCalledWith("/contratos/ct-1");
  });

  it("update retorna error cuando el contrato no existe para el usuario", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ab-1", rol: "ABOGADO" } });
    getContratoByIdForUserMock.mockResolvedValueOnce(null);

    const state = await updateContrato("ct-x", undefined, buildFormData());

    expect(state?.error).toContain("no existe");
    expect(txContratoUpdateMock).not.toHaveBeenCalled();
  });

  it("update fuerza abogadoId de sesión para no admin", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ab-9", rol: "ABOGADO" } });
    getContratoByIdForUserMock.mockResolvedValueOnce({ propiedad: { id: "prop-1" } });

    await updateContrato("ct-1", undefined, buildFormData({ abogadoId: "otro" }));

    expect(txContratoUpdateMock).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ abogadoId: "ab-9" }) })
    );
  });

  it("update sincroniza propiedad anterior y nueva cuando cambia propiedad", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ad-1", rol: "ADMIN" } });
    getContratoByIdForUserMock.mockResolvedValueOnce({ propiedad: { id: "prop-anterior" } });

    await updateContrato("ct-1", undefined, buildFormData({ propiedadId: "prop-2" }));

    expect(txPropiedadUpdateMock).toHaveBeenCalledTimes(2);
    expect(revalidatePathMock).toHaveBeenCalledWith("/contratos/ct-1");
    expect(redirectMock).toHaveBeenCalledWith("/contratos/ct-1");
  });
});
