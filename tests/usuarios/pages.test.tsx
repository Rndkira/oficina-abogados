import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  authMock,
  redirectMock,
  forbiddenMock,
  notFoundMock,
  getUsuariosMock,
  getUsuarioByIdMock,
  canReadMock,
  canCreateMock,
  canUpdateMock,
  canToggleMock,
  setUsuarioActivoMock,
} = vi.hoisted(() => ({
  authMock: vi.fn(),
  redirectMock: vi.fn(),
  forbiddenMock: vi.fn(() => {
    throw new Error("FORBIDDEN");
  }),
  notFoundMock: vi.fn(),
  getUsuariosMock: vi.fn(),
  getUsuarioByIdMock: vi.fn(),
  canReadMock: vi.fn(),
  canCreateMock: vi.fn(),
  canUpdateMock: vi.fn(),
  canToggleMock: vi.fn(),
  setUsuarioActivoMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
  forbidden: forbiddenMock,
  notFound: notFoundMock,
}));

vi.mock("@/lib/usuarios/queries", () => ({
  getUsuarios: getUsuariosMock,
  getUsuarioById: getUsuarioByIdMock,
}));

vi.mock("@/lib/usuarios/permissions", () => ({
  canReadUsuarios: canReadMock,
  canCreateUsuario: canCreateMock,
  canUpdateUsuario: canUpdateMock,
  canToggleUsuarioActivo: canToggleMock,
}));

vi.mock("@/lib/usuarios/actions", () => ({
  setUsuarioActivo: setUsuarioActivoMock,
  createUsuario: vi.fn(),
  updateUsuario: vi.fn(),
}));

vi.mock("@/app/(app)/usuarios/usuario-form", () => ({
  UsuarioForm: ({ mode }: { mode: "create" | "edit" }) => <div>FORM USUARIO {mode}</div>,
}));

import UsuariosPage from "@/app/(app)/usuarios/page";
import NuevoUsuarioPage from "@/app/(app)/usuarios/nuevo/page";
import EditarUsuarioPage from "@/app/(app)/usuarios/[id]/editar/page";

describe("usuarios pages", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    canReadMock.mockReturnValue(true);
    canCreateMock.mockReturnValue(true);
    canUpdateMock.mockReturnValue(true);
    canToggleMock.mockReturnValue(true);
  });

  it("listado redirige a /login cuando no hay sesión", async () => {
    authMock.mockResolvedValueOnce(null);

    await UsuariosPage({ searchParams: Promise.resolve({}) });

    expect(redirectMock).toHaveBeenCalledWith("/login");
  });

  it("listado usa forbidden cuando rol no puede leer", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ABOGADO" } });
    canReadMock.mockReturnValueOnce(false);

    await expect(UsuariosPage({ searchParams: Promise.resolve({}) })).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
  });

  it("listado renderiza estado vacío", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ADMIN" } });
    getUsuariosMock.mockResolvedValueOnce({ usuarios: [], total: 0, page: 1, pageSize: 10 });

    const ui = await UsuariosPage({ searchParams: Promise.resolve({}) });
    render(ui);

    expect(screen.getByText("Usuarios")).toBeInTheDocument();
    expect(screen.getByText("No hay usuarios para mostrar")).toBeInTheDocument();
  });

  it("nuevo usa forbidden cuando rol no puede crear", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ABOGADO" } });
    canCreateMock.mockReturnValueOnce(false);

    await expect(NuevoUsuarioPage()).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
  });

  it("nuevo renderiza formulario create", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ADMIN" } });

    const ui = await NuevoUsuarioPage();
    render(ui);

    expect(screen.getByText("FORM USUARIO create")).toBeInTheDocument();
  });

  it("editar llama notFound cuando no existe", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "SUPER_ADMIN" } });
    getUsuarioByIdMock.mockResolvedValueOnce(null);

    await EditarUsuarioPage({ params: Promise.resolve({ id: "usr-x" }) });

    expect(notFoundMock).toHaveBeenCalledTimes(1);
  });

  it("editar usa forbidden cuando no tiene permiso", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "ADMIN" } });
    getUsuarioByIdMock.mockResolvedValueOnce({ id: "usr-1", nombre: "Root", rol: "SUPER_ADMIN", activo: true, email: "root@demo.com" });
    canUpdateMock.mockReturnValueOnce(false);

    await expect(EditarUsuarioPage({ params: Promise.resolve({ id: "usr-1" }) })).rejects.toThrow("FORBIDDEN");
    expect(forbiddenMock).toHaveBeenCalledTimes(1);
  });

  it("editar renderiza formulario edit", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u-1", rol: "SUPER_ADMIN" } });
    getUsuarioByIdMock.mockResolvedValueOnce({
      id: "usr-1",
      nombre: "Ana",
      email: "ana@demo.com",
      rol: "ABOGADO",
      activo: true,
    });

    const ui = await EditarUsuarioPage({ params: Promise.resolve({ id: "usr-1" }) });
    render(ui);

    expect(screen.getByText("FORM USUARIO edit")).toBeInTheDocument();
  });
});
