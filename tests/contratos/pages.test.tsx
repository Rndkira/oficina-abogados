import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  authMock,
  redirectMock,
  forbiddenMock,
  notFoundMock,
  getContratosForUserMock,
  getContratoByIdForUserMock,
  getContratoFormCatalogsMock,
  canReadMock,
  canCreateMock,
  canUpdateMock,
} = vi.hoisted(() => ({
  authMock: vi.fn(),
  redirectMock: vi.fn(),
  forbiddenMock: vi.fn(() => {
    throw new Error("FORBIDDEN");
  }),
  notFoundMock: vi.fn(),
  getContratosForUserMock: vi.fn(),
  getContratoByIdForUserMock: vi.fn(),
  getContratoFormCatalogsMock: vi.fn(),
  canReadMock: vi.fn(),
  canCreateMock: vi.fn(),
  canUpdateMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
  forbidden: forbiddenMock,
  notFound: notFoundMock,
}));

vi.mock("@/lib/contratos/permissions", () => ({
  canReadContratos: canReadMock,
  canCreateContrato: canCreateMock,
  canUpdateContrato: canUpdateMock,
}));

vi.mock("@/lib/contratos/queries", () => ({
  getContratosForUser: getContratosForUserMock,
  getContratoByIdForUser: getContratoByIdForUserMock,
  getContratoFormCatalogs: getContratoFormCatalogsMock,
}));

vi.mock("@/app/(app)/contratos/contrato-form", () => ({
  ContratoForm: ({ mode }: { mode: "create" | "edit" }) => <div>FORM CONTRATO {mode}</div>,
}));

import ContratosPage from "@/app/(app)/contratos/page";
import NuevoContratoPage from "@/app/(app)/contratos/nuevo/page";
import ContratoDetallePage from "@/app/(app)/contratos/[id]/page";
import EditarContratoPage from "@/app/(app)/contratos/[id]/editar/page";

describe("contratos pages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    canReadMock.mockReturnValue(true);
    canCreateMock.mockReturnValue(true);
    canUpdateMock.mockReturnValue(true);
  });

  it("listado usa forbidden cuando el rol no puede leer", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "INVITADO" } });
    canReadMock.mockReturnValueOnce(false);

    await expect(ContratosPage({ searchParams: Promise.resolve({}) })).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
  });

  it("listado renderiza estado vacío", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ADMIN" } });
    getContratosForUserMock.mockResolvedValueOnce({ contratos: [], total: 0, page: 1, pageSize: 10 });

    const ui = await ContratosPage({ searchParams: Promise.resolve({}) });
    render(ui);

    expect(screen.getByText("Contratos")).toBeInTheDocument();
    expect(screen.getByText("No hay contratos para mostrar")).toBeInTheDocument();
  });

  it("nuevo muestra bloqueo cuando faltan catálogos", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ADMIN" } });
    getContratoFormCatalogsMock.mockResolvedValueOnce({
      propiedades: [],
      inquilinos: [{ id: "i-1", nombre: "Ana" }],
      abogados: [{ id: "ab-1", nombre: "Lic" }],
      puedeElegirAbogado: true,
    });

    const ui = await NuevoContratoPage();
    render(ui);

    expect(screen.getByText("Faltan datos previos")).toBeInTheDocument();
  });

  it("detalle llama notFound cuando no existe o no está autorizado", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ABOGADO" } });
    getContratoByIdForUserMock.mockResolvedValueOnce(null);

    await ContratoDetallePage({ params: Promise.resolve({ id: "ct-x" }) });

    expect(notFoundMock).toHaveBeenCalledTimes(1);
  });

  it("detalle renderiza información base del contrato", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ADMIN" } });
    getContratoByIdForUserMock.mockResolvedValueOnce({
      id: "ct-1",
      numero: "CT-001",
      estado: "ACTIVO",
      fechaInicio: new Date("2026-01-01"),
      fechaFin: new Date("2026-12-31"),
      montoArriendo: 25000,
      comisionPct: 10,
      deposito: 25000,
      clausulas: "Pago mensual",
      propiedad: { id: "p-1", nombre: "Casa Centro" },
      inquilino: { id: "i-1", nombre: "Ana" },
      abogado: { id: "ab-1", nombre: "Lic. Pérez" },
      _count: { pagos: 0 },
    });

    const ui = await ContratoDetallePage({ params: Promise.resolve({ id: "ct-1" }) });
    render(ui);

    expect(screen.getByText("Contrato CT-001")).toBeInTheDocument();
    expect(screen.getByText("Casa Centro")).toBeInTheDocument();
    expect(screen.getByText("Lic. Pérez")).toBeInTheDocument();
  });

  it("editar usa forbidden cuando no tiene permiso", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "INVITADO" } });
    canUpdateMock.mockReturnValueOnce(false);

    await expect(EditarContratoPage({ params: Promise.resolve({ id: "ct-1" }) })).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
  });

  it("editar renderiza formulario en modo edit", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ABOGADO" } });
    getContratoByIdForUserMock.mockResolvedValueOnce({
      id: "ct-1",
      numero: "CT-001",
      estado: "ACTIVO",
      fechaInicio: new Date("2026-01-01"),
      fechaFin: new Date("2026-12-31"),
      montoArriendo: 25000,
      comisionPct: 10,
      deposito: 25000,
      clausulas: null,
      propiedad: { id: "p-1", nombre: "Casa" },
      inquilino: { id: "i-1", nombre: "Ana" },
      abogado: { id: "ab-1", nombre: "Lic" },
      _count: { pagos: 0 },
    });
    getContratoFormCatalogsMock.mockResolvedValueOnce({
      propiedades: [{ id: "p-1", nombre: "Casa" }],
      inquilinos: [{ id: "i-1", nombre: "Ana" }],
      abogados: [{ id: "ab-1", nombre: "Lic" }],
      puedeElegirAbogado: false,
    });

    const ui = await EditarContratoPage({ params: Promise.resolve({ id: "ct-1" }) });
    render(ui);

    expect(screen.getByText("FORM CONTRATO edit")).toBeInTheDocument();
  });
});
