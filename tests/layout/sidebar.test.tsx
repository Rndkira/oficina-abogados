import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { usePathnameMock } = vi.hoisted(() => ({
  usePathnameMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: usePathnameMock,
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import { Sidebar } from "@/components/sidebar";

function expectLinkWithIcon(label: string) {
  const link = screen.getByRole("link", { name: label });
  expect(link).toBeInTheDocument();
  expect(link.querySelector("svg")).not.toBeNull();
}

describe("Sidebar boundaries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("oculta enlace de usuarios para rol ABOGADO", () => {
    usePathnameMock.mockReturnValue("/dashboard");

    render(<Sidebar rol="ABOGADO" />);

    expect(screen.queryByRole("link", { name: "Usuarios" })).not.toBeInTheDocument();
  });

  it("muestra enlace de usuarios para rol ADMIN", () => {
    usePathnameMock.mockReturnValue("/dashboard");

    render(<Sidebar rol="ADMIN" />);

    expect(screen.getByRole("link", { name: "Usuarios" })).toHaveAttribute(
      "href",
      "/usuarios"
    );
  });

  it("muestra módulos de navegación y marca la ruta activa", () => {
    usePathnameMock.mockReturnValue("/propiedades/123");

    render(<Sidebar rol="ADMIN" />);

    expectLinkWithIcon("Dashboard");
    expectLinkWithIcon("Propiedades");
    expectLinkWithIcon("Propietarios");
    expectLinkWithIcon("Inquilinos");
    expectLinkWithIcon("Contratos");
    expectLinkWithIcon("Pagos");
    expectLinkWithIcon("Casos");
    expectLinkWithIcon("Clientes");
    expectLinkWithIcon("Reportes");
    expectLinkWithIcon("Usuarios");

    const propiedadesLink = screen.getByRole("link", { name: "Propiedades" });
    expect(propiedadesLink).toHaveAttribute("aria-current", "page");
  });

  it("marca Propietarios como activo en subrutas", () => {
    usePathnameMock.mockReturnValue("/propietarios/abc/editar");

    render(<Sidebar rol="ADMIN" />);

    const propietariosLink = screen.getByRole("link", { name: "Propietarios" });
    const inquilinosLink = screen.getByRole("link", { name: "Inquilinos" });

    expect(propietariosLink).toHaveAttribute("aria-current", "page");
    expect(inquilinosLink).not.toHaveAttribute("aria-current", "page");
  });

  it("marca Inquilinos como activo en subrutas", () => {
    usePathnameMock.mockReturnValue("/inquilinos/nuevo");

    render(<Sidebar rol="ADMIN" />);

    const inquilinosLink = screen.getByRole("link", { name: "Inquilinos" });
    const propietariosLink = screen.getByRole("link", { name: "Propietarios" });

    expect(inquilinosLink).toHaveAttribute("aria-current", "page");
    expect(propietariosLink).not.toHaveAttribute("aria-current", "page");
  });
});
