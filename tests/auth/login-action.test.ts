import { beforeEach, describe, expect, it, vi } from "vitest";

const { signInMock, TestAuthError } = vi.hoisted(() => {
  class MockAuthError extends Error {
    type = "AuthError";
  }

  return {
    signInMock: vi.fn(),
    TestAuthError: MockAuthError,
  };
});

vi.mock("next-auth", () => ({
  AuthError: TestAuthError,
}));

vi.mock("@/lib/auth", () => ({
  signIn: signInMock,
}));

import { loginAction } from "@/app/(auth)/login/actions";

function buildFormData(email?: string, password?: string) {
  const formData = new FormData();
  if (email !== undefined) formData.set("email", email);
  if (password !== undefined) formData.set("password", password);
  return formData;
}

describe("loginAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("retorna error cuando faltan campos requeridos", async () => {
    const state = await loginAction(undefined, buildFormData("", ""));

    expect(state).toEqual({ error: "Email y contraseña son requeridos" });
    expect(signInMock).not.toHaveBeenCalled();
  });

  it("mapea CredentialsSignin a error legible", async () => {
    const credentialsError = new TestAuthError();
    credentialsError.type = "CredentialsSignin";
    signInMock.mockRejectedValueOnce(credentialsError);

    const state = await loginAction(
      undefined,
      buildFormData("admin@oficina.com", "bad-pass")
    );

    expect(state).toEqual({ error: "Email o contraseña incorrectos" });
  });

  it("re-lanza errores no manejados de signIn", async () => {
    const redirectError = new Error("NEXT_REDIRECT");
    signInMock.mockRejectedValueOnce(redirectError);

    await expect(
      loginAction(undefined, buildFormData("admin@oficina.com", "Admin123!"))
    ).rejects.toThrow("NEXT_REDIRECT");
  });

  it("completa login exitoso sin devolver error de formulario", async () => {
    signInMock.mockResolvedValueOnce(undefined);

    const state = await loginAction(
      undefined,
      buildFormData("admin@oficina.com", "Admin123!")
    );

    expect(state).toBeUndefined();
    expect(signInMock).toHaveBeenCalledTimes(1);
    expect(signInMock).toHaveBeenCalledWith(
      "credentials",
      expect.objectContaining({
        email: "admin@oficina.com",
        password: "Admin123!",
        redirectTo: "/dashboard",
      })
    );
  });

  it("expone error observable para usuario inactivo como credenciales inválidas", async () => {
    const inactiveUserError = new TestAuthError();
    inactiveUserError.type = "CredentialsSignin";
    signInMock.mockRejectedValueOnce(inactiveUserError);

    const state = await loginAction(
      undefined,
      buildFormData("inactivo@oficina.com", "Admin123!")
    );

    expect(state).toEqual({ error: "Email o contraseña incorrectos" });
  });
});
