import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  authMock,
  redirectMock,
  forbiddenMock,
  notFoundMock,
  getPropietariosMock,
  getPropietarioByIdMock,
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
  getPropietariosMock: vi.fn(),
  getPropietarioByIdMock: vi.fn(),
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

vi.mock("@/lib/propietarios/queries", () => ({
  getPropietarios: getPropietariosMock,
  getPropietarioById: getPropietarioByIdMock,
}));

vi.mock("@/lib/propietarios/permissions", () => ({
  canReadPropietarios: canReadMock,
  canCreatePropietario: canCreateMock,
  canUpdatePropietario: canUpdateMock,
  canDeletePropietario: canDeleteMock,
}));

vi.mock("@/app/(app)/propietarios/propietario-form", () => ({
  PropietarioForm: ({ mode }: { mode: "create" | "edit" }) => <div>FORM PROPIETARIO {mode}</div>,
}));

import PropietariosPage from "@/app/(app)/propietarios/page";
import NuevoPropietarioPage from "@/app/(app)/propietarios/nuevo/page";
import PropietarioDetallePage from "@/app/(app)/propietarios/[id]/page";
import EditarPropietarioPage from "@/app/(app)/propietarios/[id]/editar/page";

describe("propietarios pages", () => {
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

    await expect(PropietariosPage({ searchParams: Promise.resolve({}) })).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
  });

  it("listado renderiza estado vacío", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ADMIN" } });
    getPropietariosMock.mockResolvedValueOnce({ propietarios: [], total: 0, page: 1, pageSize: 10 });

    const ui = await PropietariosPage({ searchParams: Promise.resolve({}) });
    render(ui);

    expect(screen.getByText("Propietarios")).toBeInTheDocument();
    expect(screen.getByText("No hay propietarios para mostrar")).toBeInTheDocument();
  });

  it("nuevo usa forbidden cuando el rol no puede crear", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "INVITADO" } });
    canCreateMock.mockReturnValueOnce(false);

    await expect(NuevoPropietarioPage()).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
  });

  it("nuevo renderiza el formulario en modo create", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ASISTENTE" } });

    const ui = await NuevoPropietarioPage();
    render(ui);

    expect(screen.getByText("FORM PROPIETARIO create")).toBeInTheDocument();
  });

  it("detalle llama notFound cuando no existe el propietario", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ADMIN" } });
    getPropietarioByIdMock.mockResolvedValueOnce(null);

    await PropietarioDetallePage({ params: Promise.resolve({ id: "prop-x" }) });

    expect(notFoundMock).toHaveBeenCalledTimes(1);
  });

  it("detalle renderiza datos básicos del propietario", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ADMIN" } });
    getPropietarioByIdMock.mockResolvedValueOnce({
      id: "prop-1",
      nombre: "Juan Pérez",
      cedula: "001-1234567-8",
      email: "prop@demo.com",
      telefono: "809-555-1000",
      direccion: "Gazcue",
      notas: "VIP",
      _count: { propiedades: 2 },
      propiedades: [],
    });

    const ui = await PropietarioDetallePage({ params: Promise.resolve({ id: "prop-1" }) });
    render(ui);

    expect(screen.getByText("Juan Pérez")).toBeInTheDocument();
    expect(screen.getByText("001-1234567-8")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("editar usa forbidden cuando el rol no puede editar", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "INVITADO" } });
    canUpdateMock.mockReturnValueOnce(false);
    getPropietarioByIdMock.mockResolvedValueOnce({ id: "prop-1", nombre: "Juan" });

    await expect(EditarPropietarioPage({ params: Promise.resolve({ id: "prop-1" }) })).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
  });

  it("editar renderiza el formulario en modo edit", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ABOGADO" } });
    getPropietarioByIdMock.mockResolvedValueOnce({
      id: "prop-1",
      nombre: "Juan Pérez",
      cedula: "001-1234567-8",
      email: "prop@demo.com",
      telefono: "809-555-1000",
      direccion: "Gazcue",
      notas: "VIP",
      _count: { propiedades: 0 },
      propiedades: [],
    });

    const ui = await EditarPropietarioPage({ params: Promise.resolve({ id: "prop-1" }) });
    render(ui);

    expect(screen.getByText("FORM PROPIETARIO edit")).toBeInTheDocument();
  });
});
