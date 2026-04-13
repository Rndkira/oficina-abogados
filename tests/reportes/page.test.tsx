import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { authMock, redirectMock, getReportesOverviewMock } = vi.hoisted(() => ({
  authMock: vi.fn(),
  redirectMock: vi.fn(),
  getReportesOverviewMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

vi.mock("@/lib/reportes/queries", () => ({
  getReportesOverview: getReportesOverviewMock,
}));

import ReportesPage from "@/app/(app)/reportes/page";

describe("reportes page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("redirige a login cuando no hay sesión", async () => {
    authMock.mockResolvedValueOnce(null);

    await ReportesPage();

    expect(redirectMock).toHaveBeenCalledWith("/login");
    expect(getReportesOverviewMock).not.toHaveBeenCalled();
  });

  it("renderiza métricas, resúmenes y pagos pendientes", async () => {
    authMock.mockResolvedValueOnce({ user: { id: "admin-1", rol: "ADMIN" } });
    getReportesOverviewMock.mockResolvedValueOnce({
      generadoEn: new Date("2026-05-01T00:00:00.000Z"),
      kpis: {
        contratosActivos: 8,
        pagosPendientes: 3,
        casosAbiertos: 4,
        audienciasProximas: 2,
        totalPropiedades: 20,
        propiedadesDisponibles: 7,
        totalPropietarios: 10,
        totalInquilinos: 13,
      },
      resumenInmobiliario: {
        propiedadesPorEstado: [
          { estado: "DISPONIBLE", total: 7 },
          { estado: "ARRENDADA", total: 12 },
        ],
        propiedadesPorTipo: [{ tipo: "CASA", total: 9 }],
        topPropietarios: [{ id: "pr-1", nombre: "Ana", totalPropiedades: 5 }],
        topInquilinos: [{ id: "inq-1", nombre: "Pedro", totalContratos: 4 }],
      },
      resumenLegal: {
        clientesPorTipo: [{ tipo: "PERSONA_FISICA", total: 6 }],
        casosPorEstado: [{ estado: "ABIERTO", total: 4 }],
        proximasAudiencias: [
          {
            id: "aud-1",
            titulo: "Audiencia preliminar",
            fecha: new Date("2026-05-10T00:00:00.000Z"),
            lugar: "Tribunal DN",
            estado: "PROGRAMADA",
            caso: {
              id: "caso-1",
              numero: "CAS-001",
              titulo: "Caso Pérez",
              estado: "ABIERTO",
            },
          },
        ],
      },
      pagosPendientesRecientes: [
        {
          id: "pago-1",
          mes: 5,
          anio: 2026,
          montoBruto: 15000,
          fechaVencimiento: new Date("2026-05-12T00:00:00.000Z"),
          estado: "PENDIENTE",
          contrato: {
            id: "c-1",
            numero: "CTR-001",
            inquilino: { id: "inq-1", nombre: "Pedro" },
            propiedad: { id: "prop-1", nombre: "Casa Centro" },
          },
        },
      ],
    });

    const ui = await ReportesPage();
    render(ui);

    expect(screen.getByText("Reportes")).toBeInTheDocument();
    expect(screen.getByText("Contratos activos")).toBeInTheDocument();
    expect(screen.getByText("20")).toBeInTheDocument();
    expect(screen.getByText("Resumen inmobiliario")).toBeInTheDocument();
    expect(screen.getByText("Ana")).toBeInTheDocument();
    expect(screen.getByText("Resumen legal")).toBeInTheDocument();
    expect(screen.getByText("Caso Pérez")).toBeInTheDocument();
    expect(screen.getByText("Pagos pendientes recientes")).toBeInTheDocument();
    expect(screen.getByText("CTR-001")).toBeInTheDocument();

    expect(getReportesOverviewMock).toHaveBeenCalledWith({ id: "admin-1", rol: "ADMIN" });
  });
});
