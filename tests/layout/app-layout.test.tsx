import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { authMock, redirectMock } = vi.hoisted(() => ({
  authMock: vi.fn(),
  redirectMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

vi.mock("@/components/sidebar", () => ({
  Sidebar: ({ rol }: { rol: string }) => <aside data-testid="sidebar">{rol}</aside>,
}));

vi.mock("@/components/header", () => ({
  Header: ({ nombre, rol }: { nombre: string; rol: string }) => (
    <header data-testid="header">
      {nombre} - {rol}
    </header>
  ),
}));

import AppLayout from "@/app/(app)/layout";

describe("AppLayout protected boundaries", () => {
  it("redirecciona a /login cuando la sesión no existe", async () => {
    authMock.mockResolvedValueOnce(null);
    redirectMock.mockImplementationOnce(() => {
      throw new Error("NEXT_REDIRECT");
    });

    await expect(
      AppLayout({ children: <div>contenido</div> })
    ).rejects.toThrow("NEXT_REDIRECT");
    expect(redirectMock).toHaveBeenCalledWith("/login");
  });

  it("renderiza shell autenticado con sidebar, header y children", async () => {
    authMock.mockResolvedValueOnce({
      user: {
        id: "u-admin",
        nombre: "Admin Principal",
        rol: "ADMIN",
      },
    });

    const ui = await AppLayout({ children: <div>Dashboard body</div> });
    render(ui);

    expect(screen.getByTestId("sidebar")).toHaveTextContent("ADMIN");
    expect(screen.getByTestId("header")).toHaveTextContent(
      "Admin Principal - ADMIN"
    );
    expect(screen.getByText("Dashboard body")).toBeInTheDocument();
  });
});
