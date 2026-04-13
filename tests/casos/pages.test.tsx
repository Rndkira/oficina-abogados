import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  authMock,
  redirectMock,
  forbiddenMock,
  notFoundMock,
  getCasosForUserMock,
  getCasoByIdForUserMock,
  getCasoFormCatalogsMock,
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
  getCasosForUserMock: vi.fn(),
  getCasoByIdForUserMock: vi.fn(),
  getCasoFormCatalogsMock: vi.fn(),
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

vi.mock("@/lib/casos/permissions", () => ({
  canReadCasos: canReadMock,
  canCreateCaso: canCreateMock,
  canUpdateCaso: canUpdateMock,
}));

vi.mock("@/lib/casos/queries", () => ({
  getCasosForUser: getCasosForUserMock,
  getCasoByIdForUser: getCasoByIdForUserMock,
  getCasoFormCatalogs: getCasoFormCatalogsMock,
}));

vi.mock("@/app/(app)/casos/caso-form", () => ({
  CasoForm: ({ mode }: { mode: "create" | "edit" }) => <div>FORM CASO {mode}</div>,
}));

import CasosPage from "@/app/(app)/casos/page";
import NuevoCasoPage from "@/app/(app)/casos/nuevo/page";
import CasoDetallePage from "@/app/(app)/casos/[id]/page";
import EditarCasoPage from "@/app/(app)/casos/[id]/editar/page";

describe("casos pages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    canReadMock.mockReturnValue(true);
    canCreateMock.mockReturnValue(true);
    canUpdateMock.mockReturnValue(true);
  });

  it("listado usa forbidden cuando rol no puede leer", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "INVITADO" } });
    canReadMock.mockReturnValueOnce(false);

    await expect(CasosPage({ searchParams: Promise.resolve({}) })).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
  });

  it("listado renderiza estado vacío", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ADMIN" } });
    getCasosForUserMock.mockResolvedValueOnce({ casos: [], total: 0, page: 1, pageSize: 10 });

    const ui = await CasosPage({ searchParams: Promise.resolve({}) });
    render(ui);

    expect(screen.getByText("Casos")).toBeInTheDocument();
    expect(screen.getByText("No hay casos para mostrar")).toBeInTheDocument();
  });

  it("nuevo muestra bloqueo cuando faltan clientes", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ADMIN" } });
    getCasoFormCatalogsMock.mockResolvedValueOnce({
      clientes: [],
      abogados: [{ id: "ab-1", nombre: "Lic" }],
      puedeElegirAbogado: true,
    });

    const ui = await NuevoCasoPage();
    render(ui);

    expect(screen.getByText("Faltan datos previos")).toBeInTheDocument();
  });

  it("detalle llama notFound cuando no existe o no está autorizado", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ABOGADO" } });
    getCasoByIdForUserMock.mockResolvedValueOnce(null);

    await CasoDetallePage({ params: Promise.resolve({ id: "ca-x" }) });

    expect(notFoundMock).toHaveBeenCalledTimes(1);
  });

  it("detalle renderiza información base y conteos", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ADMIN" } });
    getCasoByIdForUserMock.mockResolvedValueOnce({
      id: "ca-1",
      numero: "CAS-001",
      titulo: "Cobro de alquiler",
      tipo: "INMOBILIARIO",
      estado: "ABIERTO",
      fechaApertura: new Date("2026-01-10"),
      fechaCierre: null,
      expediente: "EXP-001",
      tribunal: "Cámara Civil",
      descripcion: "Detalle",
      notas: "Notas",
      cliente: { id: "cl-1", nombre: "Cliente Uno" },
      abogado: { id: "ab-1", nombre: "Lic. Pérez" },
      _count: { audiencias: 1, documentos: 2, honorarios: 3 },
    });

    const ui = await CasoDetallePage({ params: Promise.resolve({ id: "ca-1" }) });
    render(ui);

    expect(screen.getByText("Caso CAS-001")).toBeInTheDocument();
    expect(screen.getByText("Cliente Uno")).toBeInTheDocument();
    expect(screen.getByText("Lic. Pérez")).toBeInTheDocument();
  });

  it("editar usa forbidden cuando no tiene permiso", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "INVITADO" } });
    canUpdateMock.mockReturnValueOnce(false);

    await expect(EditarCasoPage({ params: Promise.resolve({ id: "ca-1" }) })).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
  });

  it("editar renderiza formulario en modo edit", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ABOGADO" } });
    getCasoByIdForUserMock.mockResolvedValueOnce({
      id: "ca-1",
      numero: "CAS-001",
      titulo: "Cobro",
      tipo: "INMOBILIARIO",
      estado: "ABIERTO",
      descripcion: null,
      tribunal: null,
      expediente: null,
      fechaApertura: new Date("2026-01-10"),
      fechaCierre: null,
      notas: null,
      cliente: { id: "cl-1", nombre: "Cliente" },
      abogado: { id: "ab-1", nombre: "Lic" },
      _count: { audiencias: 0, documentos: 0, honorarios: 0 },
    });
    getCasoFormCatalogsMock.mockResolvedValueOnce({
      clientes: [{ id: "cl-1", nombre: "Cliente" }],
      abogados: [{ id: "ab-1", nombre: "Lic" }],
      puedeElegirAbogado: false,
    });

    const ui = await EditarCasoPage({ params: Promise.resolve({ id: "ca-1" }) });
    render(ui);

    expect(screen.getByText("FORM CASO edit")).toBeInTheDocument();
  });
});
