import { beforeEach, describe, expect, it, vi } from "vitest";

const { findUniqueMock, compareMock } = vi.hoisted(() => ({
  findUniqueMock: vi.fn(),
  compareMock: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    usuario: {
      findUnique: findUniqueMock,
    },
  },
}));

vi.mock("bcryptjs", () => ({
  default: {
    compare: compareMock,
  },
  compare: compareMock,
}));

import { authConfig } from "@/lib/auth/config";

function getCredentialsAuthorize() {
  const provider = authConfig.providers?.[0] as unknown as {
    authorize: (credentials?: Record<string, unknown>) => Promise<unknown>;
  };

  if (!provider?.authorize) {
    throw new Error("Credentials provider no configurado");
  }

  return provider.authorize;
}

describe("authConfig boundaries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rechaza login cuando la contraseña no coincide", async () => {
    const authorize = getCredentialsAuthorize();

    findUniqueMock.mockResolvedValueOnce({
      id: "u-admin",
      email: "admin@oficina.com",
      nombre: "Admin Principal",
      rol: "ADMIN",
      activo: true,
      password: "hash-admin",
    });
    compareMock.mockResolvedValueOnce(false);

    const user = await authorize({
      email: "admin@oficina.com",
      password: "bad-pass",
    });

    expect(user).toBeNull();
  });

  it("rechaza login cuando el email no existe", async () => {
    const authorize = getCredentialsAuthorize();

    findUniqueMock.mockResolvedValueOnce(null);

    const user = await authorize({
      email: "no-existe@oficina.com",
      password: "any",
    });

    expect(user).toBeNull();
    expect(compareMock).not.toHaveBeenCalled();
  });

  it("rechaza usuario inactivo aunque credenciales sean correctas", async () => {
    const authorize = getCredentialsAuthorize();

    findUniqueMock.mockResolvedValueOnce({
      id: "u-inactivo",
      email: "inactivo@oficina.com",
      nombre: "Usuario Inactivo",
      rol: "ABOGADO",
      activo: false,
      password: "hash",
    });

    const user = await authorize({
      email: "inactivo@oficina.com",
      password: "Admin123!",
    });

    expect(user).toBeNull();
    expect(compareMock).not.toHaveBeenCalled();
  });

  it("propaga contrato JWT->session con id, rol y nombre", async () => {
    const jwtCallback = authConfig.callbacks!.jwt as unknown as (params: {
      token: { id: string; nombre: string; rol: string };
      user?: { id: string; email: string; nombre: string; rol: string };
    }) => Promise<{ id: string; nombre: string; rol: string }>;

    const sessionCallback = authConfig.callbacks!.session as unknown as (params: {
      session: {
        user?: { id: string; email: string; nombre: string; rol: string };
      };
      token: { id: string; nombre: string; rol: string };
    }) => Promise<{
      user?: { id: string; email: string; nombre: string; rol: string };
    }>;

    const token = await jwtCallback({
      token: { id: "", nombre: "", rol: "ADMIN" },
      user: {
        id: "u-admin",
        email: "admin@oficina.com",
        nombre: "Admin Principal",
        rol: "ADMIN",
      },
    });

    const session = await sessionCallback({
      session: {
        user: {
          id: "",
          email: "admin@oficina.com",
          nombre: "",
          rol: "ABOGADO",
        },
      },
      token,
    });

    expect(token).toEqual({
      id: "u-admin",
      nombre: "Admin Principal",
      rol: "ADMIN",
    });
    expect(session.user?.id).toBe("u-admin");
    expect(session.user?.rol).toBe("ADMIN");
    expect(session.user?.nombre).toBe("Admin Principal");
  });

  it("expone session.user.rol y session.user.nombre desde callbacks", async () => {
    const jwtCallback = authConfig.callbacks!.jwt as unknown as (params: {
      token: { id: string; nombre: string; rol: string };
      user?: { id: string; email: string; nombre: string; rol: string };
    }) => Promise<{ id: string; nombre: string; rol: string }>;

    const sessionCallback = authConfig.callbacks!.session as unknown as (params: {
      session: {
        user?: { id: string; email: string; nombre: string; rol: string };
      };
      token: { id: string; nombre: string; rol: string };
    }) => Promise<{
      user?: { id: string; email: string; nombre: string; rol: string };
    }>;

    const token = await jwtCallback({
      token: { id: "", nombre: "", rol: "ADMIN" },
      user: {
        id: "u-abogado",
        email: "abogado@oficina.com",
        nombre: "Randy Canela",
        rol: "ABOGADO",
      },
    });

    const session = await sessionCallback({
      session: {
        user: {
          id: "",
          email: "abogado@oficina.com",
          nombre: "",
          rol: "ADMIN",
        },
      },
      token,
    });

    expect(session.user?.rol).toBe("ABOGADO");
    expect(session.user?.nombre).toBe("Randy Canela");
  });
});
