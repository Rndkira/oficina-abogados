import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  authMock,
  redirectMock,
  forbiddenMock,
  notFoundMock,
  getInquilinosMock,
  getInquilinoByIdMock,
  canReadMock,
  canCreateMock,
  canUpdateMock,
  canDeleteMock,
} = vi.hoisted(() => ({
  authMock: vi.fn(),
  redirectMock: vi.fn(),
  forbiddenMock: vi.fn(() => {
    throw new Error("FORBIDDEN");
  }),
  notFoundMock: vi.fn(),
  getInquilinosMock: vi.fn(),
  getInquilinoByIdMock: vi.fn(),
  canReadMock: vi.fn(),
  canCreateMock: vi.fn(),
  canUpdateMock: vi.fn(),
  canDeleteMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
  forbidden: forbiddenMock,
  notFound: notFoundMock,
}));

vi.mock("@/lib/inquilinos/queries", () => ({
  getInquilinos: getInquilinosMock,
  getInquilinoById: getInquilinoByIdMock,
}));

vi.mock("@/lib/inquilinos/permissions", () => ({
  canReadInquilinos: canReadMock,
  canCreateInquilino: canCreateMock,
  canUpdateInquilino: canUpdateMock,
  canDeleteInquilino: canDeleteMock,
}));

vi.mock("@/app/(app)/inquilinos/inquilino-form", () => ({
  InquilinoForm: ({ mode }: { mode: "create" | "edit" }) => <div>FORM INQUILINO {mode}</div>,
}));

import InquilinosPage from "@/app/(app)/inquilinos/page";
import NuevoInquilinoPage from "@/app/(app)/inquilinos/nuevo/page";
import InquilinoDetallePage from "@/app/(app)/inquilinos/[id]/page";
import EditarInquilinoPage from "@/app/(app)/inquilinos/[id]/editar/page";

describe("inquilinos pages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    canReadMock.mockReturnValue(true);
    canCreateMock.mockReturnValue(true);
    canUpdateMock.mockReturnValue(true);
    canDeleteMock.mockReturnValue(true);
  });

  it("listado usa forbidden cuando el rol no puede leer", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "INVITADO" } });
    canReadMock.mockReturnValueOnce(false);

    await expect(InquilinosPage({ searchParams: Promise.resolve({}) })).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
  });

  it("listado renderiza estado vacío", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ADMIN" } });
    getInquilinosMock.mockResolvedValueOnce({ inquilinos: [], total: 0, page: 1, pageSize: 10 });

    const ui = await InquilinosPage({ searchParams: Promise.resolve({}) });
    render(ui);

    expect(screen.getByText("Inquilinos")).toBeInTheDocument();
    expect(screen.getByText("No hay inquilinos para mostrar")).toBeInTheDocument();
  });

  it("nuevo usa forbidden cuando el rol no puede crear", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "INVITADO" } });
    canCreateMock.mockReturnValueOnce(false);

    await expect(NuevoInquilinoPage()).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
  });

  it("nuevo renderiza el formulario en modo create", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ASISTENTE" } });

    const ui = await NuevoInquilinoPage();
    render(ui);

    expect(screen.getByText("FORM INQUILINO create")).toBeInTheDocument();
  });

  it("detalle llama notFound cuando no existe el inquilino", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ADMIN" } });
    getInquilinoByIdMock.mockResolvedValueOnce(null);

    await InquilinoDetallePage({ params: Promise.resolve({ id: "inq-x" }) });

    expect(notFoundMock).toHaveBeenCalledTimes(1);
  });

  it("detalle renderiza datos básicos del inquilino", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ADMIN" } });
    getInquilinoByIdMock.mockResolvedValueOnce({
      id: "inq-1",
      nombre: "María López",
      cedula: "402-1234567-1",
      telefono: "809-555-2000",
      email: "inq@demo.com",
      direccion: "Piantini",
      trabajo: "Diseñadora",
      notas: "Buen historial",
      _count: { contratos: 1 },
      contratos: [],
    });

    const ui = await InquilinoDetallePage({ params: Promise.resolve({ id: "inq-1" }) });
    render(ui);

    expect(screen.getByText("María López")).toBeInTheDocument();
    expect(screen.getByText("402-1234567-1")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
  });

  it("editar usa forbidden cuando el rol no puede editar", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "INVITADO" } });
    canUpdateMock.mockReturnValueOnce(false);
    getInquilinoByIdMock.mockResolvedValueOnce({ id: "inq-1", nombre: "María" });

    await expect(EditarInquilinoPage({ params: Promise.resolve({ id: "inq-1" }) })).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
  });

  it("editar renderiza el formulario en modo edit", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ABOGADO" } });
    getInquilinoByIdMock.mockResolvedValueOnce({
      id: "inq-1",
      nombre: "María López",
      cedula: "402-1234567-1",
      telefono: "809-555-2000",
      email: "inq@demo.com",
      direccion: "Piantini",
      trabajo: "Diseñadora",
      notas: "Buen historial",
      _count: { contratos: 0 },
      contratos: [],
    });

    const ui = await EditarInquilinoPage({ params: Promise.resolve({ id: "inq-1" }) });
    render(ui);

    expect(screen.getByText("FORM INQUILINO edit")).toBeInTheDocument();
  });
});
