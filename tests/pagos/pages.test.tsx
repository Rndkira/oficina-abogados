import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { authMock, redirectMock, forbiddenMock, getPagosForUserMock, getPagoFormCatalogsMock, canReadMock, canCreateMock } =
  vi.hoisted(() => ({
    authMock: vi.fn(),
    redirectMock: vi.fn(),
    forbiddenMock: vi.fn(() => {
      throw new Error("FORBIDDEN");
    }),
    getPagosForUserMock: vi.fn(),
    getPagoFormCatalogsMock: vi.fn(),
    canReadMock: vi.fn(),
    canCreateMock: vi.fn(),
  }));

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
  forbidden: forbiddenMock,
}));

vi.mock("@/lib/pagos/permissions", () => ({
  canReadPagos: canReadMock,
  canCreatePago: canCreateMock,
}));

vi.mock("@/lib/pagos/queries", () => ({
  getPagosForUser: getPagosForUserMock,
  getPagoFormCatalogs: getPagoFormCatalogsMock,
}));

vi.mock("@/app/(app)/pagos/pago-form", () => ({
  PagoForm: () => <div>FORM PAGO</div>,
}));

import PagosPage from "@/app/(app)/pagos/page";
import NuevoPagoPage from "@/app/(app)/pagos/nuevo/page";

describe("pagos pages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    canReadMock.mockReturnValue(true);
    canCreateMock.mockReturnValue(true);
  });

  it("listado redirige a /login cuando no hay sesión", async () => {
    authMock.mockResolvedValueOnce(null);

    await PagosPage({ searchParams: Promise.resolve({}) });

    expect(redirectMock).toHaveBeenCalledWith("/login");
  });

  it("listado usa forbidden cuando rol no puede leer", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "INVITADO" } });
    canReadMock.mockReturnValueOnce(false);

    await expect(PagosPage({ searchParams: Promise.resolve({}) })).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
  });

  it("listado renderiza estado vacío", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ADMIN" } });
    getPagosForUserMock.mockResolvedValueOnce({ pagos: [], total: 0, page: 1, pageSize: 10 });

    const ui = await PagosPage({ searchParams: Promise.resolve({}) });
    render(ui);

    expect(screen.getByText("Pagos")).toBeInTheDocument();
    expect(screen.getByText("No hay pagos para mostrar")).toBeInTheDocument();
  });

  it("nuevo redirige a /login cuando no hay sesión", async () => {
    authMock.mockResolvedValueOnce(null);

    await NuevoPagoPage();

    expect(redirectMock).toHaveBeenCalledWith("/login");
  });

  it("nuevo usa forbidden cuando rol no puede crear", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "INVITADO" } });
    canCreateMock.mockReturnValueOnce(false);

    await expect(NuevoPagoPage()).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
  });

  it("nuevo muestra bloqueo cuando no hay contratos elegibles", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ADMIN" } });
    getPagoFormCatalogsMock.mockResolvedValueOnce({ contratos: [] });

    const ui = await NuevoPagoPage();
    render(ui);

    expect(screen.getByText("No hay contratos elegibles")).toBeInTheDocument();
  });

  it("nuevo renderiza formulario", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ADMIN" } });
    getPagoFormCatalogsMock.mockResolvedValueOnce({
      contratos: [
        {
          id: "ct-1",
          numero: "CT-001",
          inquilino: { nombre: "Ana" },
          propiedad: { nombre: "Casa" },
        },
      ],
    });

    const ui = await NuevoPagoPage();
    render(ui);

    expect(screen.getByText("FORM PAGO")).toBeInTheDocument();
  });
});
