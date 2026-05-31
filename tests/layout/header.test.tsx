import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { signOutMock } = vi.hoisted(() => ({
  signOutMock: vi.fn(),
}));

vi.mock("next-auth/react", () => ({
  signOut: signOutMock,
}));

vi.mock("@/components/shared/theme-provider", () => ({
  useTheme: () => ({
    theme: "light",
    setTheme: vi.fn(),
  }),
  ThemeProvider: ({ children }: any) => children,
}));

vi.mock("@/app/(app)/dashboard/notificaciones-actions", () => ({
  getAlertasAction: vi.fn().mockResolvedValue({ success: true, data: [] }),
}));

import { Header } from "@/components/header";

describe("Header boundaries", () => {
  it("muestra nombre, rol e iniciales del usuario", () => {
    render(<Header nombre="Randy Canela" rol="ABOGADO" />);

    expect(screen.getByText("Randy Canela")).toBeInTheDocument();
    expect(screen.getByText("Abogado")).toBeInTheDocument();
    expect(screen.getByText("RC")).toBeInTheDocument();
  });

  it("ejecuta signOut con callbackUrl /login", () => {
    let redirectedTo: string | undefined;
    signOutMock.mockImplementation(({ callbackUrl }: { callbackUrl: string }) => {
      redirectedTo = callbackUrl;
      return Promise.resolve();
    });

    render(<Header nombre="María Pérez" rol="ADMIN" />);

    fireEvent.click(screen.getByText("María Pérez").closest("button")!);
    const logoutButton = screen.getByRole("button", { name: "Cerrar sesión" });

    expect(logoutButton).toBeInTheDocument();
    fireEvent.click(logoutButton);

    expect(signOutMock).toHaveBeenCalledTimes(1);
    expect(redirectedTo).toBe("/login");
    expect(screen.queryByRole("button", { name: "Cerrar sesión" })).not.toBeInTheDocument();
  });
});
