import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  authMock,
  redirectMock,
  forbiddenMock,
  notFoundMock,
  getClientesMock,
  getClienteByIdMock,
  getClienteFormCatalogsMock,
  canCreateClienteMock,
  canEditClienteMock,
  canDeleteClienteMock,
  crearClienteMock,
  actualizarClienteMock,
} = vi.hoisted(() => ({
  authMock: vi.fn(),
  redirectMock: vi.fn(),
  forbiddenMock: vi.fn(),
  notFoundMock: vi.fn(),
  getClientesMock: vi.fn(),
  getClienteByIdMock: vi.fn(),
  getClienteFormCatalogsMock: vi.fn(),
  canCreateClienteMock: vi.fn(),
  canEditClienteMock: vi.fn(),
  canDeleteClienteMock: vi.fn(),
  crearClienteMock: vi.fn(),
  actualizarClienteMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
  forbidden: forbiddenMock,
  notFound: notFoundMock,
}));

vi.mock("@/lib/clientes/queries", () => ({
  getClientes: getClientesMock,
  getClienteById: getClienteByIdMock,
  getClienteFormCatalogs: getClienteFormCatalogsMock,
}));

vi.mock("@/lib/clientes/permissions", () => ({
  canCreateCliente: canCreateClienteMock,
  canEditCliente: canEditClienteMock,
  canDeleteCliente: canDeleteClienteMock,
}));

vi.mock("@/components/clientes/ClienteForm", () => ({
  ClienteForm: ({ title }: { title: string }) => <div>{title}</div>,
}));

vi.mock("@/app/(app)/clientes/actions", () => ({
  crearCliente: crearClienteMock,
  actualizarCliente: actualizarClienteMock,
}));

import ClientesPage from "@/app/(app)/clientes/page";
import ClienteDetallePage from "@/app/(app)/clientes/[id]/page";
import EditarClientePage from "@/app/(app)/clientes/[id]/editar/page";
import NuevoClientePage from "@/app/(app)/clientes/nuevo/page";

describe("clientes page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    canCreateClienteMock.mockReturnValue(true);
    canDeleteClienteMock.mockReturnValue(false);
    canEditClienteMock.mockResolvedValue(false);
  });

  it("ADMIN ve lista de clientes", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "admin-1", rol: "ADMIN" } });
    getClientesMock.mockResolvedValueOnce({
      clientes: [
        {
          id: "cli-1",
          nombre: "Ana Pérez",
          tipo: "PERSONA_FISICA",
          cedula: "00112345678",
          rnc: null,
          _count: { casos: 1, honorarios: 2 },
        },
      ],
      total: 1,
      page: 1,
      pageSize: 10,
    });

    const ui = await ClientesPage({ searchParams: Promise.resolve({}) });
    render(ui);

    expect(screen.getByText("Clientes")).toBeInTheDocument();
    expect(screen.getByText("Ana Pérez")).toBeInTheDocument();
  });

  it("ASISTENTE ve lista en modo lectura", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "as-1", rol: "ASISTENTE" } });
    canCreateClienteMock.mockReturnValueOnce(false);
    getClientesMock.mockResolvedValueOnce({
      clientes: [
        {
          id: "cli-2",
          nombre: "Empresa SRL",
          tipo: "PERSONA_JURIDICA",
          cedula: null,
          rnc: "132000999",
          _count: { casos: 0, honorarios: 0 },
        },
      ],
      total: 1,
      page: 1,
      pageSize: 10,
    });

    const ui = await ClientesPage({ searchParams: Promise.resolve({}) });
    render(ui);

    expect(screen.getByText("Empresa SRL")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Nuevo cliente" })).not.toBeInTheDocument();
  });

  it("aplica filtros de tipo y búsqueda", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "admin-1", rol: "ADMIN" } });
    getClientesMock.mockResolvedValueOnce({
      clientes: [],
      total: 0,
      page: 1,
      pageSize: 10,
    });

    const ui = await ClientesPage({
      searchParams: Promise.resolve({ tipo: "PERSONA_FISICA", search: "ana" }),
    });
    render(ui);

    expect(getClientesMock).toHaveBeenCalledWith({
      tipo: "PERSONA_FISICA",
      search: "ana",
      page: 1,
      pageSize: 10,
    });
    expect(screen.getByText("No hay clientes para mostrar")).toBeInTheDocument();
  });

  it("muestra controles de paginación y usa page searchParam", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "admin-1", rol: "ADMIN" } });
    getClientesMock.mockResolvedValueOnce({
      clientes: [
        {
          id: "cli-11",
          nombre: "Cliente 11",
          tipo: "PERSONA_FISICA",
          cedula: "00100000011",
          rnc: null,
          _count: { casos: 1, honorarios: 0 },
        },
      ],
      total: 25,
      page: 2,
      pageSize: 10,
    });

    const ui = await ClientesPage({ searchParams: Promise.resolve({ page: "2", search: "ana" }) });
    render(ui);

    expect(getClientesMock).toHaveBeenCalledWith({
      tipo: undefined,
      search: "ana",
      page: 2,
      pageSize: 10,
    });
    expect(screen.getByRole("link", { name: "Anterior" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Siguiente" })).toBeInTheDocument();
  });

  it("detalle renderiza conteo de casos y honorarios", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "admin-1", rol: "ADMIN" } });
    canEditClienteMock.mockResolvedValueOnce(true);
    canDeleteClienteMock.mockReturnValueOnce(true);
    getClienteByIdMock.mockResolvedValueOnce({
      id: "cli-1",
      nombre: "Cliente Detalle",
      tipo: "PERSONA_FISICA",
      cedula: "00112345678",
      rnc: null,
      telefono: null,
      email: null,
      direccion: null,
      notas: null,
      propietario: null,
      inquilino: null,
      _count: { casos: 3, honorarios: 7 },
      casos: [],
    });

    const ui = await ClienteDetallePage({ params: Promise.resolve({ id: "cli-1" }) });
    render(ui);

    expect(screen.getByText("Casos")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByText("Honorarios")).toBeInTheDocument();
    expect(screen.getByText("7")).toBeInTheDocument();
  });

  it("nuevo retorna forbidden para ASISTENTE", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "as-1", rol: "ASISTENTE" } });
    canCreateClienteMock.mockReturnValueOnce(false);

    await NuevoClientePage();

    expect(forbiddenMock).toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalledWith("/clientes");
  });

  it("editar retorna forbidden para ASISTENTE", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "as-1", rol: "ASISTENTE" } });
    getClienteByIdMock.mockResolvedValueOnce({
      id: "cli-1",
      nombre: "Cliente",
      tipo: "PERSONA_FISICA",
      cedula: null,
      rnc: null,
      telefono: null,
      email: null,
      direccion: null,
      notas: null,
      propietarioId: null,
      inquilinoId: null,
      propietario: null,
      inquilino: null,
      _count: { casos: 0, honorarios: 0 },
      casos: [],
    });
    canEditClienteMock.mockResolvedValueOnce(false);

    await EditarClientePage({ params: Promise.resolve({ id: "cli-1" }) });

    expect(forbiddenMock).toHaveBeenCalled();
  });

  it("editar retorna forbidden para ABOGADO sin caso", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "ab-1", rol: "ABOGADO" } });
    getClienteByIdMock.mockResolvedValueOnce({
      id: "cli-2",
      nombre: "Cliente",
      tipo: "PERSONA_FISICA",
      cedula: null,
      rnc: null,
      telefono: null,
      email: null,
      direccion: null,
      notas: null,
      propietarioId: null,
      inquilinoId: null,
      propietario: null,
      inquilino: null,
      _count: { casos: 0, honorarios: 0 },
      casos: [],
    });
    canEditClienteMock.mockResolvedValueOnce(false);

    await EditarClientePage({ params: Promise.resolve({ id: "cli-2" }) });

    expect(canEditClienteMock).toHaveBeenCalledWith("ab-1", "cli-2", "ABOGADO");
    expect(forbiddenMock).toHaveBeenCalled();
  });
});
