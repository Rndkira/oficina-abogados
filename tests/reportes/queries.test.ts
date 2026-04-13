import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  contratoCountMock,
  contratoGroupByMock,
  pagoCountMock,
  pagoFindManyMock,
  casoCountMock,
  casoGroupByMock,
  audienciaCountMock,
  audienciaFindManyMock,
  propiedadCountMock,
  propiedadGroupByMock,
  propietarioCountMock,
  propietarioFindManyMock,
  inquilinoCountMock,
  inquilinoFindManyMock,
  clienteGroupByMock,
} = vi.hoisted(() => ({
  contratoCountMock: vi.fn(),
  contratoGroupByMock: vi.fn(),
  pagoCountMock: vi.fn(),
  pagoFindManyMock: vi.fn(),
  casoCountMock: vi.fn(),
  casoGroupByMock: vi.fn(),
  audienciaCountMock: vi.fn(),
  audienciaFindManyMock: vi.fn(),
  propiedadCountMock: vi.fn(),
  propiedadGroupByMock: vi.fn(),
  propietarioCountMock: vi.fn(),
  propietarioFindManyMock: vi.fn(),
  inquilinoCountMock: vi.fn(),
  inquilinoFindManyMock: vi.fn(),
  clienteGroupByMock: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    contrato: {
      count: contratoCountMock,
      groupBy: contratoGroupByMock,
    },
    pago: {
      count: pagoCountMock,
      findMany: pagoFindManyMock,
    },
    caso: {
      count: casoCountMock,
      groupBy: casoGroupByMock,
    },
    audiencia: {
      count: audienciaCountMock,
      findMany: audienciaFindManyMock,
    },
    propiedad: {
      count: propiedadCountMock,
      groupBy: propiedadGroupByMock,
    },
    propietario: {
      count: propietarioCountMock,
      findMany: propietarioFindManyMock,
    },
    inquilino: {
      count: inquilinoCountMock,
      findMany: inquilinoFindManyMock,
    },
    clienteLegal: {
      groupBy: clienteGroupByMock,
    },
  },
}));

import { getReportesOverview } from "@/lib/reportes/queries";

function setupDefaultMocks() {
  contratoCountMock.mockResolvedValue(2);
  pagoCountMock.mockResolvedValue(3);
  casoCountMock.mockResolvedValue(1);
  audienciaCountMock.mockResolvedValue(1);

  propiedadCountMock.mockResolvedValueOnce(12).mockResolvedValueOnce(5);
  propietarioCountMock.mockResolvedValue(4);
  inquilinoCountMock.mockResolvedValue(6);

  propiedadGroupByMock.mockResolvedValueOnce([
    { estado: "DISPONIBLE", _count: { _all: 5 } },
    { estado: "ARRENDADA", _count: { _all: 7 } },
  ]);
  propiedadGroupByMock.mockResolvedValueOnce([
    { tipo: "CASA", _count: { _all: 6 } },
    { tipo: "APARTAMENTO", _count: { _all: 6 } },
  ]);
  propiedadGroupByMock.mockResolvedValueOnce([
    { propietarioId: "pr-1", _count: { _all: 4 } },
    { propietarioId: "pr-2", _count: { _all: 3 } },
  ]);

  propietarioFindManyMock.mockResolvedValue([
    { id: "pr-1", nombre: "Ana" },
    { id: "pr-2", nombre: "Luis" },
  ]);

  contratoGroupByMock.mockResolvedValue([
    { inquilinoId: "inq-1", _count: { _all: 3 } },
    { inquilinoId: "inq-2", _count: { _all: 2 } },
  ]);

  inquilinoFindManyMock.mockResolvedValue([
    { id: "inq-1", nombre: "Pedro" },
    { id: "inq-2", nombre: "María" },
  ]);

  clienteGroupByMock.mockResolvedValue([{ tipo: "PERSONA_FISICA", _count: { _all: 3 } }]);
  casoGroupByMock.mockResolvedValue([{ estado: "ABIERTO", _count: { _all: 1 } }]);

  audienciaFindManyMock.mockResolvedValue([
    {
      id: "aud-1",
      titulo: "Audiencia preliminar",
      fecha: new Date("2026-05-10T15:00:00.000Z"),
      lugar: "Palacio de Justicia",
      estado: "PROGRAMADA",
      caso: {
        id: "caso-1",
        numero: "CAS-001",
        titulo: "Caso Uno",
        estado: "ABIERTO",
      },
    },
  ]);

  pagoFindManyMock.mockResolvedValue([
    {
      id: "pago-1",
      mes: 5,
      anio: 2026,
      montoBruto: 25000,
      fechaVencimiento: new Date("2026-05-15T00:00:00.000Z"),
      estado: "PENDIENTE",
      contrato: {
        id: "c-1",
        numero: "CTR-001",
        inquilino: { id: "inq-1", nombre: "Pedro" },
        propiedad: { id: "prop-1", nombre: "Casa Centro" },
      },
    },
  ]);
}

describe("reportes queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupDefaultMocks();
  });

  it("construye overview con agregaciones de resumen", async () => {
    const result = await getReportesOverview({ id: "admin-1", rol: "ADMIN" });

    expect(result.kpis).toEqual({
      contratosActivos: 2,
      pagosPendientes: 3,
      casosAbiertos: 1,
      audienciasProximas: 1,
      totalPropiedades: 12,
      propiedadesDisponibles: 5,
      totalPropietarios: 4,
      totalInquilinos: 6,
    });

    expect(result.resumenInmobiliario.topPropietarios).toEqual([
      { id: "pr-1", nombre: "Ana", totalPropiedades: 4 },
      { id: "pr-2", nombre: "Luis", totalPropiedades: 3 },
    ]);
    expect(result.resumenInmobiliario.topInquilinos).toEqual([
      { id: "inq-1", nombre: "Pedro", totalContratos: 3 },
      { id: "inq-2", nombre: "María", totalContratos: 2 },
    ]);

    expect(contratoCountMock).toHaveBeenCalledWith({
      where: {
        estado: { in: ["ACTIVO"] },
      },
    });
    expect(propiedadCountMock).toHaveBeenNthCalledWith(1, { where: {} });
    expect(clienteGroupByMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {},
      })
    );
  });

  it("aplica scoping por abogado para usuario no admin", async () => {
    await getReportesOverview({ id: "ab-9", rol: "ABOGADO" });

    expect(contratoCountMock).toHaveBeenCalledWith({
      where: {
        abogadoId: "ab-9",
        estado: { in: ["ACTIVO"] },
      },
    });
    expect(pagoCountMock).toHaveBeenCalledWith({
      where: {
        estado: "PENDIENTE",
        contrato: { abogadoId: "ab-9" },
      },
    });
    expect(propietarioCountMock).toHaveBeenCalledWith({
      where: {
        propiedades: {
          some: { abogadoId: "ab-9" },
        },
      },
    });
    expect(inquilinoCountMock).toHaveBeenCalledWith({
      where: {
        contratos: {
          some: { abogadoId: "ab-9" },
        },
      },
    });
    expect(propiedadGroupByMock).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({
        by: ["propietarioId"],
        where: { abogadoId: "ab-9" },
      })
    );
    expect(contratoGroupByMock).toHaveBeenCalledWith(
      expect.objectContaining({
        by: ["inquilinoId"],
        where: { abogadoId: "ab-9" },
      })
    );
    expect(clienteGroupByMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          casos: {
            some: { abogadoId: "ab-9" },
          },
        },
      })
    );
  });
});
