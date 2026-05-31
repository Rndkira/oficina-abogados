import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  authMock,
  contratoCountMock,
  pagoAggregateMock,
  casoCountMock,
  audienciaFindManyMock,
  getDashboardChartsDataMock,
} = vi.hoisted(() => ({
  authMock: vi.fn(),
  contratoCountMock: vi.fn(),
  pagoAggregateMock: vi.fn(),
  casoCountMock: vi.fn(),
  audienciaFindManyMock: vi.fn(),
  getDashboardChartsDataMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  auth: authMock,
}));

vi.mock("@/lib/dashboard/queries", () => ({
  getDashboardChartsData: getDashboardChartsDataMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    contrato: { count: contratoCountMock },
    pago: { aggregate: pagoAggregateMock },
    caso: { count: casoCountMock },
    audiencia: { findMany: audienciaFindManyMock },
  },
}));

import DashboardPage from "@/app/(app)/dashboard/page";

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });

  return { promise, resolve };
}

function assertMetricValue(label: string, expectedValue: string) {
  const labelNode = screen.getByText(label);
  const card = labelNode.closest("div");

  if (!card) {
    throw new Error(`No se encontró contenedor para la métrica ${label}`);
  }

  expect(within(card).getByText(expectedValue)).toBeInTheDocument();
}

describe("Dashboard rendering/data boundaries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renderiza valores reales del dashboard y detalle de audiencias para ADMIN", async () => {
    const fechaAudiencia = new Date("2026-05-10T14:30:00.000Z");

    authMock.mockResolvedValueOnce({
      user: { id: "admin-1", rol: "ADMIN" },
    });
    contratoCountMock.mockResolvedValueOnce(4);
    pagoAggregateMock.mockResolvedValueOnce({
      _count: 2,
      _sum: { montoBruto: 125000 },
    });
    casoCountMock.mockResolvedValueOnce(3);
    audienciaFindManyMock.mockResolvedValueOnce([
      {
        id: "a-1",
        titulo: "Audiencia preliminar",
        lugar: "Tribunal DN",
        estado: "PROGRAMADA",
        fecha: fechaAudiencia,
        caso: { titulo: "Caso Pérez", tipo: "CIVIL" },
      },
    ]);
    getDashboardChartsDataMock.mockResolvedValueOnce({
      financiero: [],
      propiedades: [],
      casos: [],
    });

    const ui = await DashboardPage();
    render(ui);

    const montoEsperado = new Intl.NumberFormat("es-DO", {
      style: "currency",
      currency: "DOP",
      minimumFractionDigits: 0,
    }).format(125000);

    const fechaEsperada = new Intl.DateTimeFormat("es-DO", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(fechaAudiencia);

    expect(screen.getByText("Vista ejecutiva y analítica global")).toBeInTheDocument();
    assertMetricValue("Contratos Activos", "4");
    assertMetricValue("Pagos Pendientes", "2");
    assertMetricValue("Casos Abiertos", "3");
    assertMetricValue("Audiencias Próximas", "1");
    expect(screen.getByText(montoEsperado)).toBeInTheDocument();

    expect(screen.getByText("Caso Pérez")).toBeInTheDocument();
    expect(screen.getByText("Audiencia preliminar")).toBeInTheDocument();
    expect(screen.getByText("Tribunal DN")).toBeInTheDocument();
    expect(screen.getByText("PROGRAMADA")).toBeInTheDocument();
    expect(screen.getByText(fechaEsperada)).toBeInTheDocument();

    expect(contratoCountMock).toHaveBeenCalledWith({
      where: { estado: "ACTIVO" },
    });
    expect(pagoAggregateMock).toHaveBeenCalledWith({
      where: {
        estado: "PENDIENTE",
        contrato: {},
      },
      _count: true,
      _sum: { montoBruto: true },
    });
    expect(casoCountMock).toHaveBeenCalledWith({
      where: {
        estado: { in: ["ABIERTO", "EN_PROCESO"] },
      },
    });
    expect(audienciaFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          estado: "PROGRAMADA",
          caso: {},
        }),
        take: 5,
      })
    );
  });

  it("muestra dashboard vacío sin errores para ABOGADO", async () => {
    authMock.mockResolvedValueOnce({
      user: { id: "abogado-77", rol: "ABOGADO" },
    });
    contratoCountMock.mockResolvedValueOnce(0);
    pagoAggregateMock.mockResolvedValueOnce({
      _count: 0,
      _sum: { montoBruto: null },
    });
    casoCountMock.mockResolvedValueOnce(0);
    audienciaFindManyMock.mockResolvedValueOnce([]);
    getDashboardChartsDataMock.mockResolvedValueOnce({
      financiero: [],
      propiedades: [],
      casos: [],
    });

    const ui = await DashboardPage();
    render(ui);

    expect(screen.getByText("Resumen analítico de tus asignaciones")).toBeInTheDocument();
    assertMetricValue("Contratos Activos", "0");
    assertMetricValue("Pagos Pendientes", "0");
    assertMetricValue("Casos Abiertos", "0");
    assertMetricValue("Audiencias Próximas", "0");
    expect(screen.getByText("Sin monto pendiente")).toBeInTheDocument();
    expect(
      screen.getByText("No hay audiencias programadas")
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    expect(contratoCountMock).toHaveBeenCalledWith({
      where: { abogadoId: "abogado-77", estado: "ACTIVO" },
    });
    expect(pagoAggregateMock).toHaveBeenCalledWith({
      where: {
        estado: "PENDIENTE",
        contrato: { abogadoId: "abogado-77" },
      },
      _count: true,
      _sum: { montoBruto: true },
    });
    expect(casoCountMock).toHaveBeenCalledWith({
      where: {
        abogadoId: "abogado-77",
        estado: { in: ["ABIERTO", "EN_PROCESO"] },
      },
    });
    expect(audienciaFindManyMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          estado: "PROGRAMADA",
          caso: { abogadoId: "abogado-77" },
        }),
        take: 5,
      })
    );
  });

  it("inicia las 5 consultas del dashboard en paralelo", async () => {
    authMock.mockResolvedValueOnce({
      user: { id: "admin-1", rol: "ADMIN" },
    });

    const contratos = createDeferred<number>();
    const pagos = createDeferred<{ _count: number; _sum: { montoBruto: number | null } }>();
    const casos = createDeferred<number>();
    const audiencias = createDeferred<
      Array<{
        id: string;
        titulo: string;
        lugar: string | null;
        estado: string;
        fecha: Date;
        caso: { titulo: string; tipo: string };
      }>
    >();
    const graficos = createDeferred<any>();

    contratoCountMock.mockReturnValueOnce(contratos.promise);
    pagoAggregateMock.mockReturnValueOnce(pagos.promise);
    casoCountMock.mockReturnValueOnce(casos.promise);
    audienciaFindManyMock.mockReturnValueOnce(audiencias.promise);
    getDashboardChartsDataMock.mockReturnValueOnce(graficos.promise);

    const pagePromise = DashboardPage();
    await Promise.resolve();

    expect(contratoCountMock).toHaveBeenCalledTimes(1);
    expect(pagoAggregateMock).toHaveBeenCalledTimes(1);
    expect(casoCountMock).toHaveBeenCalledTimes(1);
    expect(audienciaFindManyMock).toHaveBeenCalledTimes(1);
    expect(getDashboardChartsDataMock).toHaveBeenCalledTimes(1);

    contratos.resolve(1);
    pagos.resolve({ _count: 1, _sum: { montoBruto: 5000 } });
    casos.resolve(1);
    audiencias.resolve([]);
    graficos.resolve({ financiero: [], propiedades: [], casos: [] });

    const ui = await pagePromise;
    render(ui);

    expect(screen.getByText("Dashboard")).toBeInTheDocument();
  });
});
