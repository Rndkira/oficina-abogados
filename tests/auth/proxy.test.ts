import { describe, expect, it, vi } from "vitest";

const { authMock } = vi.hoisted(() => ({
  authMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}));

import { proxy } from "@/proxy";

function buildRequest(pathname: string) {
  return {
    nextUrl: { pathname },
    url: `https://oficina.test${pathname}`,
  } as Parameters<typeof proxy>[0];
}

describe("proxy auth boundaries", () => {
  it("redirige a /login cuando no hay sesión en ruta protegida", async () => {
    authMock.mockResolvedValueOnce(null);

    const response = await proxy(buildRequest("/dashboard"));

    expect(response.headers.get("location")).toBe(
      "https://oficina.test/login"
    );
  });

  it("redirige a /dashboard cuando ya autenticado entra a /login", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "u1" } });

    const response = await proxy(buildRequest("/login"));

    expect(response.headers.get("location")).toBe(
      "https://oficina.test/dashboard"
    );
  });

  it("permite /login cuando no hay sesión", async () => {
    authMock.mockResolvedValueOnce(null);

    const response = await proxy(buildRequest("/login"));

    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("después de logout bloquea rutas protegidas y devuelve a /login", async () => {
    authMock.mockResolvedValueOnce(null);

    const response = await proxy(buildRequest("/casos"));

    expect(response.headers.get("location")).toBe("https://oficina.test/login");
  });

  it("permite ruta protegida con sesión activa y la bloquea tras invalidación", async () => {
    authMock
      .mockResolvedValueOnce({ user: { id: "u-admin" } })
      .mockResolvedValueOnce(null);

    const beforeLogout = await proxy(buildRequest("/pagos"));
    const afterLogout = await proxy(buildRequest("/pagos"));

    expect(beforeLogout.headers.get("x-middleware-next")).toBe("1");
    expect(afterLogout.headers.get("location")).toBe("https://oficina.test/login");
  });
});
