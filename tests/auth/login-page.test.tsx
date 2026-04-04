import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { useActionStateMock } = vi.hoisted(() => ({
  useActionStateMock: vi.fn(),
}));

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();
  return {
    ...actual,
    useActionState: useActionStateMock,
  };
});

vi.mock("@/app/(auth)/login/actions", () => ({
  loginAction: vi.fn(),
}));

import LoginPage from "@/app/(auth)/login/page";

describe("Login route group boundaries", () => {
  it("muestra un error legible al usuario cuando el login falla", () => {
    useActionStateMock.mockReturnValueOnce([
      { error: "Email o contraseña incorrectos" },
      vi.fn(),
      false,
    ]);

    render(<LoginPage />);

    expect(screen.getByText("Email o contraseña incorrectos")).toBeInTheDocument();
  });

  it("renderiza /login sin shell autenticado", () => {
    useActionStateMock.mockReturnValueOnce([undefined, vi.fn(), false]);

    render(<LoginPage />);

    expect(screen.getByRole("heading", { name: "Oficina de Abogados" })).toBeInTheDocument();
    expect(screen.getByLabelText("Correo electrónico")).toBeRequired();
    expect(screen.getByLabelText("Contraseña")).toBeRequired();
    expect(screen.queryByRole("link", { name: "Dashboard" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cerrar sesión" })).not.toBeInTheDocument();
  });
});
